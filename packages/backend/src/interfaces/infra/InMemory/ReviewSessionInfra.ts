import DuplicateActiveReviewSessionError from "@/domains/ReviewSession/DuplicateActiveReviewSessionError.js";
import IReviewSessionRepository, {
  type NewReviewSession,
} from "@/domains/ReviewSession/IReviewSessionRepository.js";
import ReviewSession, {
  type NewReviewSessionItem,
} from "@/domains/ReviewSession/index.js";
import ReviewSessionItem from "@/domains/ReviewSession/ReviewSessionItem.js";
import type { InMemoryUserQuizStateInfra } from "./UserQuizStateInfra.js";

/**
 * 作成者を持たないため、項目は削除（deleteQuiz）されない限り閲覧できるものとして扱う。
 * states を渡すと、MySQL 版の結合と同じく、読み取り時に問題の復習期限を項目へ入れる。
 * トランザクションもロックも持たないため、ForUpdate 版は通常の読み取りと同じ。
 */
export class InMemoryReviewSessionInfra implements IReviewSessionRepository {
  public DB = new Map<bigint, ReviewSession>();
  private nextSessionId = 1n;
  private nextItemId = 1n;

  constructor(private states?: InMemoryUserQuizStateInfra) {}

  async findActiveByUid(uid: string): Promise<ReviewSession | null> {
    const session = [...this.DB.values()].find(
      (candidate) => candidate.uid === uid && candidate.completedAt === null,
    );
    return session ? this.read(session) : null;
  }

  async findActiveByUidForUpdate(uid: string): Promise<ReviewSession | null> {
    return this.findActiveByUid(uid);
  }

  async findById(uid: string, id: bigint): Promise<ReviewSession | null> {
    const session = this.DB.get(id);
    return session && session.uid === uid ? this.read(session) : null;
  }

  async findByItemIdForUpdate(
    uid: string,
    itemId: bigint,
  ): Promise<ReviewSession | null> {
    const session = [...this.DB.values()].find(
      (candidate) =>
        candidate.uid === uid &&
        candidate.items.some((item) => item.id === itemId),
    );
    return session ? this.read(session) : null;
  }

  async saveAnswer(
    sessionId: bigint,
    item: ReviewSessionItem,
    closedAt: Date | null,
  ): Promise<void> {
    const session = this.DB.get(sessionId);
    if (!session) throw new Error("Review session was not found");
    const items = session.items.map((saved) =>
      saved.id === item.id ? item : saved,
    );
    this.DB.set(sessionId, this.copy(session, { items }));
    if (closedAt !== null) await this.close(sessionId, closedAt);
  }

  async addItem(sessionId: bigint, item: NewReviewSessionItem): Promise<void> {
    const session = this.DB.get(sessionId);
    if (!session) throw new Error("Review session was not found");
    // MySQL 版の UNIQUE(session_id, quiz_id)・UNIQUE(session_id, position) を再現する。
    if (
      session.items.some(
        (saved) => saved.qid === item.qid || saved.position === item.position,
      )
    ) {
      throw new Error("Duplicate review session item");
    }
    const added = new ReviewSessionItem(
      this.nextItemId++,
      item.qid,
      item.position,
      item.dueAt,
      item.lastAnsweredAt,
      null,
    );
    this.DB.set(
      sessionId,
      this.copy(session, { items: [...session.items, added] }),
    );
  }

  async listQidsStartedOn(uid: string, studyDate: string): Promise<string[]> {
    const qids = new Set<string>();
    for (const session of this.DB.values()) {
      if (session.uid !== uid || session.studyDate !== studyDate) continue;
      for (const item of session.items) {
        if (item.exclusion === null && item.qid !== null) qids.add(item.qid);
      }
    }
    return [...qids];
  }

  async create(session: NewReviewSession): Promise<bigint> {
    if (await this.findActiveByUid(session.uid)) {
      throw new DuplicateActiveReviewSessionError();
    }
    const id = this.nextSessionId++;
    const items = session.targets.map(
      ({ qid, dueAt }, position) =>
        new ReviewSessionItem(
          this.nextItemId++,
          qid,
          position,
          dueAt,
          null,
          null,
        ),
    );
    this.DB.set(
      id,
      new ReviewSession(
        id,
        session.uid,
        session.studyDate,
        session.dueBefore,
        session.startedAt,
        null,
        items,
      ),
    );
    return id;
  }

  async close(id: bigint, completedAt: Date): Promise<void> {
    const session = this.DB.get(id);
    if (!session || session.completedAt !== null) return;
    this.DB.set(id, this.copy(session, { completedAt }));
  }

  /** 問題の削除（外部キーの SET NULL）を再現する。 */
  deleteQuiz(qid: string): void {
    for (const session of this.DB.values()) {
      const items = session.items.map((item) =>
        item.qid === qid
          ? new ReviewSessionItem(
              item.id,
              null,
              item.position,
              item.dueAt,
              item.lastAnsweredAt,
              item.completedAt,
              item.quizDueAt,
              item.isAccessible,
            )
          : item,
      );
      this.DB.set(session.id, this.copy(session, { items }));
    }
  }

  /** MySQL 版の user_quiz_states との結合を再現する。 */
  private async read(session: ReviewSession): Promise<ReviewSession> {
    const states = this.states;
    if (!states) return session;
    const items = await Promise.all(
      session.items.map(async (item) => {
        const state =
          item.qid === null
            ? null
            : await states.findByUidAndQid(session.uid, item.qid);
        return new ReviewSessionItem(
          item.id,
          item.qid,
          item.position,
          item.dueAt,
          item.lastAnsweredAt,
          item.completedAt,
          state?.nextReviewAt ?? null,
          item.isAccessible,
        );
      }),
    );
    return this.copy(session, { items });
  }

  private copy(
    session: ReviewSession,
    change: { completedAt?: Date; items?: readonly ReviewSessionItem[] },
  ): ReviewSession {
    return new ReviewSession(
      session.id,
      session.uid,
      session.studyDate,
      session.dueBefore,
      session.startedAt,
      change.completedAt ?? session.completedAt,
      change.items ?? session.items,
    );
  }
}

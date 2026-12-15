import DuplicateActiveReviewSessionError from "@/domains/ReviewSession/DuplicateActiveReviewSessionError.js";
import ReviewSession, {
  type NewReviewSessionItem,
} from "@/domains/ReviewSession/index.js";
import IReviewSessionRepository, {
  type NewReviewSession,
} from "@/domains/ReviewSession/IReviewSessionRepository.js";
import ReviewSessionItem from "@/domains/ReviewSession/ReviewSessionItem.js";
import { sql } from "kysely";
import KyselyClientManager from "./kysely/KyselyClientManager.js";
import { toUnsignedId } from "./kysely/unsignedId.js";

/** 1 文で送る項目数。数千件の対象でもプレースホルダーの上限に掛からないようにする。 */
const ITEM_CHUNK_SIZE = 500;

const isDuplicateKeyError = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "ER_DUP_ENTRY";

export default class ReviewSessionInfra implements IReviewSessionRepository {
  constructor(private clientManager: KyselyClientManager) {}

  async findActiveByUid(uid: string): Promise<ReviewSession | null> {
    const row = await this.selectSessions()
      .where("users.uid", "=", uid)
      .where("review_sessions.active_user_id", "is not", null)
      .executeTakeFirst();
    return row ? this.toReviewSession(row) : null;
  }

  async findActiveByUidForUpdate(uid: string): Promise<ReviewSession | null> {
    this.requireTransaction("Locking a review session");
    const row = await this.selectSessions()
      .where("users.uid", "=", uid)
      .where("review_sessions.active_user_id", "is not", null)
      // users の行までロックしないよう、ロックするのは復習セッションの行だけにする。
      .forUpdate("review_sessions")
      .executeTakeFirst();
    return row ? this.toReviewSession(row) : null;
  }

  async findByItemIdForUpdate(
    uid: string,
    itemId: bigint,
  ): Promise<ReviewSession | null> {
    this.requireTransaction("Locking a review session");
    const row = await this.selectSessions()
      .where("users.uid", "=", uid)
      .where("review_sessions.id", "=", (eb) =>
        eb
          .selectFrom("review_session_items")
          .select("review_session_items.session_id")
          .where("review_session_items.id", "=", toUnsignedId(itemId)),
      )
      .forUpdate("review_sessions")
      .executeTakeFirst();
    return row ? this.toReviewSession(row) : null;
  }

  async saveAnswer(
    sessionId: bigint,
    item: ReviewSessionItem,
    closedAt: Date | null,
  ): Promise<void> {
    // 項目と復習セッションの完了を一緒に確定させ、全問完了なのに開いたままの回を残さないため。
    this.requireTransaction("Saving a review session answer");
    await this.clientManager
      .getClient()
      .updateTable("review_session_items")
      .set({
        last_answered_at: item.lastAnsweredAt,
        completed_at: item.completedAt,
      })
      .where("id", "=", toUnsignedId(item.id))
      .where("session_id", "=", toUnsignedId(sessionId))
      .execute();
    if (closedAt !== null) await this.close(sessionId, closedAt);
  }

  async addItem(sessionId: bigint, item: NewReviewSessionItem): Promise<void> {
    // 復習セッションのロックの中で出題順を決めるため、同じトランザクションで足す。
    this.requireTransaction("Adding a review session item");
    // 一意制約違反は、ロックの取り忘れなどの不具合なので、握りつぶさずに投げる。
    await this.clientManager
      .getClient()
      .insertInto("review_session_items")
      .columns([
        "session_id",
        "quiz_id",
        "position",
        "due_at",
        "last_answered_at",
      ])
      .expression((eb) =>
        eb
          .selectFrom("quizzes")
          .select((eb) => [
            eb.val(toUnsignedId(sessionId)).as("session_id"),
            "quizzes.id",
            eb.val(item.position).as("position"),
            eb.val(item.dueAt).as("due_at"),
            eb.val(item.lastAnsweredAt).as("last_answered_at"),
          ])
          .where("quizzes.qid", "=", item.qid),
      )
      .execute();
  }

  async findById(uid: string, id: bigint): Promise<ReviewSession | null> {
    const row = await this.selectSessions()
      .where("users.uid", "=", uid)
      .where("review_sessions.id", "=", toUnsignedId(id))
      .executeTakeFirst();
    return row ? this.toReviewSession(row) : null;
  }

  async listQidsStartedOn(uid: string, studyDate: string): Promise<string[]> {
    const rows = await this.clientManager
      .getClient()
      .selectFrom("review_session_items")
      .innerJoin(
        "review_sessions",
        "review_session_items.session_id",
        "review_sessions.id",
      )
      .innerJoin("users", "review_sessions.user_id", "users.id")
      // 削除された問題（quiz_id が NULL）は内部結合で落ちる。
      .innerJoin("quizzes", "review_session_items.quiz_id", "quizzes.id")
      .select("quizzes.qid")
      .distinct()
      .where("users.uid", "=", uid)
      // DATE 列へは暦日の文字列のまま比べる（Date にすると接続のタイムゾーンで日付がずれ得る）。
      .where("review_sessions.study_date", "=", sql<Date>`${studyDate}`)
      // 取得時と同じく、閲覧できるのは本人が作成した問題だけ。
      .whereRef("quizzes.creator_id", "=", "review_sessions.user_id")
      .execute();
    return rows.map((row) => row.qid);
  }

  async create(session: NewReviewSession): Promise<bigint> {
    const client = this.clientManager.getClient();
    if (!client.isTransaction) {
      // 復習セッションだけが保存され、session_item が欠けた回を残さないため。
      throw new Error("Creating a review session requires a transaction");
    }
    const { id: userId } = await client
      .selectFrom("users")
      .select("id")
      .where("uid", "=", session.uid)
      .executeTakeFirstOrThrow();

    let sessionId: bigint;
    try {
      const inserted = await client
        .insertInto("review_sessions")
        .values({
          user_id: userId,
          // DATE 列へは暦日の文字列のまま渡す
          // （Date にすると接続のタイムゾーンで日付がずれ得る）
          study_date: session.studyDate,
          due_before: session.dueBefore,
          created_at: session.startedAt,
          completed_at: null,
          active_user_id: userId,
        })
        .executeTakeFirstOrThrow();
      if (inserted.insertId === undefined) {
        throw new Error("Inserted review session has no id");
      }
      sessionId = inserted.insertId;
    } catch (error) {
      // 一意制約は active_user_id だけなので、重複は「進行中の回が既にある」を意味する。
      if (isDuplicateKeyError(error)) {
        throw new DuplicateActiveReviewSessionError(error);
      }
      throw error;
    }

    // item に追加する処理
    for (
      let start = 0;
      start < session.targets.length;
      start += ITEM_CHUNK_SIZE
    ) {
      const chunk = session.targets.slice(start, start + ITEM_CHUNK_SIZE);
      const quizIds = new Map(
        (
          await client
            .selectFrom("quizzes")
            .select(["id", "qid"])
            .where(
              "qid",
              "in",
              chunk.map((target) => target.qid),
            )
            .execute()
        ).map((quiz) => [quiz.qid, quiz.id]),
      );
      const values = chunk.flatMap((target, index) => {
        const quizId = quizIds.get(target.qid);
        // 抽出後に削除された問題は補充せず、位置を空けたまま対象から外す。
        if (quizId === undefined) return [];
        return [
          {
            session_id: toUnsignedId(sessionId),
            quiz_id: quizId,
            position: start + index,
            due_at: target.dueAt,
          },
        ];
      });
      if (values.length > 0) {
        await client
          .insertInto("review_session_items")
          .values(values)
          .execute();
      }
    }
    return sessionId;
  }

  async close(id: bigint, completedAt: Date): Promise<void> {
    await this.clientManager
      .getClient()
      .updateTable("review_sessions")
      .set({ completed_at: completedAt, active_user_id: null })
      .where("id", "=", toUnsignedId(id))
      .where("completed_at", "is", null)
      .execute();
  }

  private requireTransaction(operation: string) {
    if (!this.clientManager.getClient().isTransaction) {
      throw new Error(`${operation} requires a transaction`);
    }
  }

  private selectSessions() {
    return this.clientManager
      .getClient()
      .selectFrom("review_sessions")
      .innerJoin("users", "review_sessions.user_id", "users.id")
      .select([
        // mysql2 が BIGINT を number へ丸める経路を避けるため、文字列で受ける。
        sql<string>`CAST(review_sessions.id AS CHAR)`.as("id_text"),
        "users.uid",
        // DATE をそのまま読むと、mysql2 がプロセスのタイムゾーンの 0 時として Date にする。
        sql<string>`DATE_FORMAT(review_sessions.study_date, '%Y-%m-%d')`.as(
          "study_date",
        ),
        "review_sessions.due_before",
        "review_sessions.created_at",
        "review_sessions.completed_at",
      ]);
  }

  private async toReviewSession(row: {
    id_text: string;
    uid: string;
    study_date: string;
    due_before: Date;
    created_at: Date;
    completed_at: Date | null;
  }): Promise<ReviewSession> {
    const id = BigInt(row.id_text);
    const items = await this.clientManager
      .getClient()
      .selectFrom("review_session_items")
      .innerJoin(
        "review_sessions",
        "review_session_items.session_id",
        "review_sessions.id",
      )
      .leftJoin("quizzes", "review_session_items.quiz_id", "quizzes.id")
      // 解き直しの時刻は、項目に持たず問題の今の復習期限から読む。主キーで結合するので行は増えない。
      .leftJoin("user_quiz_states", (join) =>
        join
          .onRef("user_quiz_states.user_id", "=", "review_sessions.user_id")
          .onRef(
            "user_quiz_states.quiz_id",
            "=",
            "review_session_items.quiz_id",
          ),
      )
      .select([
        sql<string>`CAST(review_session_items.id AS CHAR)`.as("id_text"),
        "quizzes.qid",
        // 問題の一覧・by-ids と同じく、閲覧できるのは本人が作成した問題だけ。
        sql<number>`quizzes.creator_id <=> review_sessions.user_id`.as(
          "is_accessible",
        ),
        "review_session_items.position",
        "review_session_items.due_at",
        "review_session_items.last_answered_at",
        "review_session_items.completed_at",
        "user_quiz_states.next_review_at",
      ])
      .where("review_session_items.session_id", "=", toUnsignedId(id))
      .orderBy("review_session_items.position")
      .execute();

    return new ReviewSession(
      id,
      row.uid,
      row.study_date,
      row.due_before,
      row.created_at,
      row.completed_at,
      items.map(
        (item) =>
          new ReviewSessionItem(
            BigInt(item.id_text),
            item.qid,
            item.position,
            item.due_at,
            item.last_answered_at,
            item.completed_at,
            item.next_review_at,
            Number(item.is_accessible) === 1,
          ),
      ),
    );
  }
}

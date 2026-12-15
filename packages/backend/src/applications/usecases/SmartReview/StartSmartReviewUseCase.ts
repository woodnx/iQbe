import ITransactionManager from "@/applications/shared/ITransactionManager.js";
import DuplicateActiveReviewSessionError from "@/domains/ReviewSession/DuplicateActiveReviewSessionError.js";
import type ReviewSession from "@/domains/ReviewSession/index.js";
import IReviewSessionRepository from "@/domains/ReviewSession/IReviewSessionRepository.js";
import IUserQuizStateRepository from "@/domains/UserQuizState/IUserQuizStateRepository.js";
import { nextStudyDayStart, toStudyDate } from "@/plugins/day.js";
import { Result } from "@/shared/Result.js";
import type { SmartReviewDTO } from "@/types/dto.js";
import { loadTodayReview } from "./loadTodayReview.js";
import { currentSecond, toSmartReviewSessionDTO } from "./SmartReviewMapper.js";

/** 今日復習する対象がなければ session は null。今日の進捗は today で分かる。 */
export type StartSmartReviewResult = Result<SmartReviewDTO>;

export class StartSmartReviewUseCase {
  constructor(
    private transactionManager: ITransactionManager,
    private reviewSessionRepository: IReviewSessionRepository,
    private userQuizStateRepository: IUserQuizStateRepository,
  ) {}

  async execute(uid: string): Promise<StartSmartReviewResult> {
    try {
      return await this.transactionManager.begin(
        () => this.startInTransaction(uid),

        // 同時に復習セッションが開始された場合，開くタイミングで負けた側が，
        // 勝った側の確定した復習セッションを読み直せるようにする
        { isolationLevel: "read committed" },
      );
    } catch (error) {
      if (!(error instanceof DuplicateActiveReviewSessionError)) throw error;

      // 同時に開始した別のリクエストが先に復習セッションを作った
      // 進行中の回を一つに保つため、それを返す
      const winner = await this.reviewSessionRepository.findActiveByUid(uid);

      // 先に作った側で発生したエラー等で開けなかった場合，そのままエラーを返す
      if (!winner) throw error;

      const now = currentSecond();
      return Result.success({
        session: toSmartReviewSessionDTO(winner, now),
        today: await loadTodayReview(this.repositories(), uid, now),
      });
    }
  }

  private async startInTransaction(
    uid: string,
  ): Promise<StartSmartReviewResult> {
    const now = currentSecond();
    const today = toStudyDate(now);

    // 進行中の復習セッションを読み、使えなければ閉じる
    let session: ReviewSession | null =
      await this.reviewSessionRepository.findActiveByUid(uid);
    if (
      session &&
      // 日付が変わった，または残りの問題が削除されるなど解答を伴わずに終わっていた
      // 進行中の復習セッションは閉じ，今日の対象で選び直す
      (session.isStartedBefore(today) || session.hasNothingLeft(now))
    ) {
      await this.reviewSessionRepository.close(session.id, now);
      session = null;
    }

    // まだ復習が必要な問題を読む
    const dueBefore = nextStudyDayStart(now); // 期限 == 翌日の 0 時
    const due = await this.userQuizStateRepository.listDueBefore(
      uid,
      dueBefore,
    );

    // 進行中の復習セッションが無く，まだ復習すべき問題があれば新規作成
    if (!session && due.length > 0) {
      const id = await this.reviewSessionRepository.create({
        uid,
        studyDate: today,
        dueBefore,
        startedAt: now,
        targets: due.map((state) => {
          if (state.nextReviewAt === null) {
            throw new Error("A due review state has no due time");
          }
          return { qid: state.qid, dueAt: state.nextReviewAt };
        }),
      });
      session = await this.reviewSessionRepository.findById(uid, id);
      if (!session) throw new Error("Created review session was not found");
    }

    return Result.success({
      session: session ? toSmartReviewSessionDTO(session, now) : null,
      today: await loadTodayReview(this.repositories(), uid, now, due),
    });
  }

  private repositories() {
    return {
      reviewSessionRepository: this.reviewSessionRepository,
      userQuizStateRepository: this.userQuizStateRepository,
    };
  }
}

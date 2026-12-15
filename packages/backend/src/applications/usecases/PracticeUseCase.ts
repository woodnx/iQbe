import ITransactionManager from "../shared/ITransactionManager.js";
import ReviewService from "../services/ReviewService.js";
import { isMissingParentError } from "../shared/isMissingParentError.js";
import IGrowthEventRepository from "@/domains/GrowthEvent/IGrowthEventRepository.js";
import GrowthEvent, {
  type GrowthEventType,
} from "@/domains/GrowthEvent/index.js";
import DuplicateClientAttemptError from "@/domains/History/DuplicateClientAttemptError.js";
import IHistoryRepository from "@/domains/History/IHistoryRepository.js";
import History, { placeOnStudyDays } from "@/domains/History/index.js";
import IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import IReviewSessionRepository from "@/domains/ReviewSession/IReviewSessionRepository.js";
import type { ReviewSessionAnswer } from "@/domains/ReviewSession/index.js";
import type IUserPreferenceRepository from "@/domains/UserPreference/IUserPreferenceRepository.js";
import UserPreference from "@/domains/UserPreference/index.js";
import IUserQuizStateRepository from "@/domains/UserQuizState/IUserQuizStateRepository.js";
import {
  CURRENT_REVIEW_SETTINGS_VERSION,
  toReviewJudgement,
} from "@/domains/UserQuizState/ReviewScheduler.js";
import type { QuizLearningState } from "@/domains/UserQuizState/index.js";
import { ErrorCode } from "@/shared/ErrorCode.js";
import { Result } from "@/shared/Result.js";

export type PracticeAttemptResult = {
  /** histories.id の 10 進文字列。 */
  attemptId: string;
  qid: string;
  judgement: number;
  /** サーバーが確定した解答時刻（ISO 8601、UTC）。 */
  practicedAt: string;
  /** FSRS 接続前に保存された解答の再送では null。 */
  outcome: {
    previousJudgement: number | null;
    review: { state: QuizLearningState; nextReviewAt: string };
    growthEvents: GrowthEventType[];
    studyDate: string;
    dailyAttemptNumber: number;
  } | null;
};

export type PracticeErrorCode =
  | typeof ErrorCode.QUIZ_NOT_FOUND
  | typeof ErrorCode.CLIENT_ATTEMPT_ID_CONFLICT
  | typeof ErrorCode.REVIEW_SESSION_ITEM_NOT_FOUND
  | typeof ErrorCode.REVIEW_SESSION_ITEM_QUIZ_MISMATCH;
type AddPracticeResult = Result<PracticeAttemptResult, PracticeErrorCode>;

const CORRECT = 1;

const QUIZ_NOT_FOUND = Result.failure(
  ErrorCode.QUIZ_NOT_FOUND,
  "指定された問題が見つかりません",
);

const CLIENT_ATTEMPT_ID_CONFLICT = Result.failure(
  ErrorCode.CLIENT_ATTEMPT_ID_CONFLICT,
  "同じ clientAttemptId で異なる解答が登録されています",
);

const REVIEW_SESSION_ITEM_NOT_FOUND = Result.failure(
  ErrorCode.REVIEW_SESSION_ITEM_NOT_FOUND,
  "指定された復習の項目が見つかりません",
);

const REVIEW_SESSION_ITEM_QUIZ_MISMATCH = Result.failure(
  ErrorCode.REVIEW_SESSION_ITEM_QUIZ_MISMATCH,
  "指定された復習の項目と問題が一致しません",
);

/**
 * 復習セッションの項目への解答を受け付けないときに、トランザクションの中から投げる。
 * 学習状態の行の作成などを取り消すため、結果を返さず例外でトランザクションを抜ける。
 */
class RejectedReviewSessionAnswer extends Error {
  constructor(readonly result: AddPracticeResult) {
    super("Review session answer was rejected");
  }
}

const laterOf = (instant: Date, other: Date | null) =>
  other !== null && other.getTime() > instant.getTime() ? other : instant;

function toPracticeAttemptResult(
  historyId: bigint,
  history: History,
  growthEvents: GrowthEventType[],
): PracticeAttemptResult {
  const outcome = history.reviewOutcome;
  const placement = history.studyDayPlacement;
  return {
    attemptId: String(historyId),
    qid: history.qid,
    judgement: history.judgement,
    practicedAt: history.practicedAt.toISOString(),
    outcome:
      outcome && placement
        ? {
            previousJudgement: outcome.previousJudgement,
            review: {
              state: outcome.reviewState,
              nextReviewAt: outcome.nextReviewAt.toISOString(),
            },
            growthEvents,
            studyDate: placement.studyDate,
            dailyAttemptNumber: placement.dailyAttemptNumber,
          }
        : null,
  };
}

export default class PracticeUseCase {
  constructor(
    private transactionManager: ITransactionManager,
    private quizRepository: IQuizRepository,
    private historyRepository: IHistoryRepository,
    private userQuizStateRepository: IUserQuizStateRepository,
    private growthEventRepository: IGrowthEventRepository,
    private reviewService: ReviewService,
    private reviewSessionRepository: IReviewSessionRepository,
    private userPreferenceRepository: IUserPreferenceRepository,
  ) {}

  /**
   * @param reviewSessionItemId スマート復習の項目への解答なら、その項目。指定するとモードは SMART_REVIEW。
   */
  async addPractice(
    uid: string,
    qid: string,
    judgement: number,
    pressedWordPosition: number,
    clientAttemptId: string,
    reviewSessionItemId: bigint | null = null,
  ): Promise<AddPracticeResult> {
    const requested = new History(
      qid,
      uid,
      pressedWordPosition,
      judgement,
      new Date(),
      clientAttemptId,
      null,
      reviewSessionItemId === null ? "FREE" : "SMART_REVIEW",
      null,
      null,
      reviewSessionItemId,
    );

    const savedResult = await this.findSavedAttemptResult(requested);
    if (savedResult) return savedResult;

    const resolved = await this.resolveCanonicalRequest(requested);
    if (!resolved) return QUIZ_NOT_FOUND;
    const { request: canonicalRequest, isOwnQuiz } = resolved;

    try {
      const confirmed = await this.transactionManager.begin(
        () => this.recordNewAttempt(canonicalRequest, isOwnQuiz),
        // 既定の REPEATABLE READ だと、ロック待ちの前に読んだスナップショットを使い続け、
        // 先に確定した解答が見えない
        // （https://dev.mysql.com/doc/refman/9.1/en/innodb-transaction-isolation-levels.html ）。
        { isolationLevel: "read committed" },
      );
      return Result.success(confirmed);
    } catch (error) {
      if (error instanceof RejectedReviewSessionAnswer) return error.result;
      if (error instanceof DuplicateClientAttemptError) {
        // 同じ clientAttemptId の同時送信に負けた。勝った側は確定済みなので読み直す。
        const winner = await this.findSavedAttemptResult(canonicalRequest);
        if (winner) return winner;
        // 勝者の確定後に問題が削除されると、履歴も連鎖削除される。
        if (!(await this.quizRepository.findByQid(qid))) return QUIZ_NOT_FOUND;
        throw error.cause;
      }
      // 問題が存在確認の後に削除された場合だけ 404 にする。他の DB エラーは隠さない。
      if (
        isMissingParentError(error) &&
        !(await this.quizRepository.findByQid(qid))
      ) {
        return QUIZ_NOT_FOUND;
      }
      throw error;
    }
  }

  /**
   * 保存値の qid にそろえた解答と、本人が作成した問題か（開始時の対象の選び方と同じ条件）を返す。
   * 作成者はトランザクションの外で読むが、開始後に変わった問題は読み取りのたびに閲覧不可と判定される。
   */
  private async resolveCanonicalRequest(
    requested: History,
  ): Promise<{ request: History; isOwnQuiz: boolean } | null> {
    const quiz = await this.quizRepository.findByQid(requested.qid);
    if (!quiz) return null;
    const request = new History(
      quiz.qid,
      requested.uid,
      requested.pressedWordPosition,
      requested.judgement,
      requested.practicedAt,
      requested.clientAttemptId,
      null,
      requested.mode,
      null,
      null,
      requested.reviewSessionItemId,
    );
    return { request, isOwnQuiz: quiz.isEditable(requested.uid) };
  }

  private async findSavedAttemptResult(
    requested: History,
  ): Promise<AddPracticeResult | null> {
    const clientAttemptId = requested.clientAttemptId;
    if (clientAttemptId === null) {
      throw new Error("Requested attempt has no clientAttemptId");
    }
    return this.transactionManager.begin(
      async () => {
        const saved = await this.historyRepository.findByClientAttemptId(
          requested.uid,
          clientAttemptId,
        );
        if (!saved) return null;
        const resolved = await this.resolveCanonicalRequest(requested);
        return this.replaySavedAttempt(saved, resolved?.request ?? requested);
      },
      { isolationLevel: "repeatable read" },
    );
  }

  /**
   * @param isOwnQuiz 本人が作成した問題か。演習で間違えた問題を今の復習セッションに足すかの判断に使う。
   */
  private async recordNewAttempt(
    requested: History,
    isOwnQuiz: boolean,
  ): Promise<PracticeAttemptResult> {
    const { uid, qid, judgement, reviewSessionItemId } = requested;
    // ① 同じ問題への解答は、学習状態のロックを取った順に処理する。
    const savedState = await this.userQuizStateRepository.findOrCreateForUpdate(
      uid,
      qid,
    );
    // ② 復習セッションのロックは学習状態の後に取る（⑤も同じ順）。順序をそろえてデッドロックを防ぐ。
    // 履歴に項目の ID を書く前に、本人の項目であることを確かめる。
    const reviewSession =
      reviewSessionItemId === null
        ? null
        : await this.reviewSessionRepository.findByItemIdForUpdate(
            uid,
            reviewSessionItemId,
          );
    if (reviewSessionItemId !== null && reviewSession === null) {
      throw new RejectedReviewSessionAnswer(REVIEW_SESSION_ITEM_NOT_FOUND);
    }
    const pastAttempts = await this.historyRepository.listByUidAndQid(uid, qid);
    const previousState = this.reviewService.resolvePreviousState(
      savedState,
      pastAttempts,
    );
    // 間違えた問題を再び出すまでの分数は、解答した時点の個人設定を使い、履歴にも残す。
    const { learningStepMinutes } =
      (await this.userPreferenceRepository.findByUid(uid)) ??
      UserPreference.default(uid);

    // 時刻をロック取得後に読むのは、確定時刻の順序を処理順と一致させるため。
    const nextState = this.reviewService.scheduleReview(
      previousState,
      toReviewJudgement(judgement),
      laterOf(new Date(), previousState.lastReviewedAt),
      learningStepMinutes,
    );
    const { lastReviewedAt: practicedAt, nextReviewAt } = nextState;
    if (practicedAt === null || nextReviewAt === null) {
      throw new Error("Scheduled review has no time");
    }

    // 過去の解答と並べて番号を振り、既存履歴の移行と同じ規則にする。
    const placement = placeOnStudyDays([
      ...pastAttempts.map((pastAttempt) => pastAttempt.practicedAt),
      practicedAt,
    ]).at(-1);
    if (placement === undefined) throw new Error("Attempt has no study day");

    // ③ 項目への反映を、保存より前に決める。食い違いはここで拒否し、何も書かずに抜ける。
    const sessionAnswer =
      reviewSession === null || reviewSessionItemId === null
        ? null
        : reviewSession.answer(
            reviewSessionItemId,
            qid,
            judgement,
            practicedAt,
            placement.studyDate,
          );
    if (sessionAnswer?.kind === "REJECTED") {
      throw new RejectedReviewSessionAnswer(REVIEW_SESSION_ITEM_QUIZ_MISMATCH);
    }

    const previousJudgement = pastAttempts.at(-1)?.judgement ?? null;

    const confirmed = new History(
      qid,
      uid,
      requested.pressedWordPosition,
      judgement,
      practicedAt,
      requested.clientAttemptId,
      null,
      requested.mode,
      placement,
      {
        previousJudgement,
        reviewState: nextState.state,
        nextReviewAt,
        reviewSettingsVersion: CURRENT_REVIEW_SETTINGS_VERSION,
        learningStepMinutes: learningStepMinutes.value,
      },
      reviewSessionItemId,
    );
    // ④ 今までどおりの保存。
    const historyId = await this.historyRepository.add(confirmed);
    await this.userQuizStateRepository.save(nextState);
    const growthEvents = GrowthEvent.detect(
      {
        judgement,
        previousJudgement,
        hasCorrectAnswerBefore: pastAttempts.some(
          (pastAttempt) => pastAttempt.judgement === CORRECT,
        ),
        previousDueAt: previousState.nextReviewAt,
        answeredAt: practicedAt,
      },
      historyId,
    );
    await this.growthEventRepository.insertAll(growthEvents);

    // ⑤ 復習セッションの進み具合。
    if (reviewSession !== null) {
      await this.saveSessionAnswer(reviewSession.id, sessionAnswer);
    } else {
      const active =
        await this.reviewSessionRepository.findActiveByUidForUpdate(uid);
      if (active !== null && judgement === CORRECT) {
        // 別モードの正解でも、今日の復習セッションの同じ問題は片付いたものとする。
        await this.saveSessionAnswer(
          active.id,
          active.completeByOtherMode(qid, practicedAt, placement.studyDate),
        );
      } else if (active !== null) {
        // 別モードで間違えた問題は、今の復習セッションの末尾に再表示待ちとして足す。
        const addition = active.addRetryItem({
          qid,
          isAccessible: isOwnQuiz,
          answeredAt: practicedAt,
          dueAt: nextReviewAt,
          today: placement.studyDate,
        });
        if (addition.kind === "ADDED") {
          await this.reviewSessionRepository.addItem(active.id, addition.item);
        }
      }
    }

    return toPracticeAttemptResult(
      historyId,
      confirmed,
      growthEvents.map((event) => event.type),
    );
  }

  /** APPLIED だけを保存する。IGNORED（閉じた・前日の復習セッションなど）は解答だけを残す。 */
  private async saveSessionAnswer(
    sessionId: bigint,
    answer: ReviewSessionAnswer | null,
  ) {
    if (answer?.kind !== "APPLIED") return;
    await this.reviewSessionRepository.saveAnswer(
      sessionId,
      answer.item,
      answer.closedAt,
    );
  }

  private async replaySavedAttempt(
    saved: History,
    requested: History,
  ): Promise<AddPracticeResult> {
    if (!saved.hasSameAnswer(requested)) return CLIENT_ATTEMPT_ID_CONFLICT;
    if (saved.id === null) throw new Error("Saved history has no id");
    const growthEvents = saved.reviewOutcome
      ? await this.growthEventRepository.listTypesByHistoryId(saved.id)
      : [];
    return {
      ok: true,
      data: toPracticeAttemptResult(saved.id, saved, growthEvents),
    };
  }
}

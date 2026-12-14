import { toReviewJudgement } from "../UserQuizState/ReviewScheduler.js";
import ReviewSessionItem from "./ReviewSessionItem.js";
import {
  summarizeReviewSession,
  type ReviewSessionProgress,
} from "./ReviewSessionProgress.js";

const CORRECT = 1;

/**
 * 解答は保存するが、進み具合は変えない理由。解答を失わないため、API は拒否しない。
 * - CLOSED: 閉じた復習セッションへ遅れて届いた。
 * - STARTED_BEFORE_TODAY: 前日以前に開始した復習セッション。次の開始で閉じる。
 * - ITEM_EXCLUDED: 削除・閲覧不可の項目。
 * - ITEM_COMPLETED: 完了済みの項目。完了は取り消さない。
 * - NO_MATCHING_ITEM: 別モードで正解した問題が、この復習セッションに無い。
 */
export type ReviewSessionIgnoredReason =
  | "CLOSED"
  | "STARTED_BEFORE_TODAY"
  | "ITEM_EXCLUDED"
  | "ITEM_COMPLETED"
  | "NO_MATCHING_ITEM";

/**
 * 解答を反映した結果。
 * - APPLIED: item を保存する。closedAt があれば、有効な項目がすべて完了したので復習セッションも閉じる。
 * - IGNORED: 何も保存しない。
 * - REJECTED: 解答そのものを受け付けない（項目と問題が食い違う）。
 */
export type ReviewSessionAnswer =
  | Readonly<{
      kind: "APPLIED";
      item: ReviewSessionItem;
      closedAt: Date | null;
    }>
  | Readonly<{ kind: "IGNORED"; reason: ReviewSessionIgnoredReason }>
  | Readonly<{ kind: "REJECTED"; reason: "QUIZ_MISMATCH" }>;

/** 解答を記録した項目を作る。項目を進める手段を ReviewSession に限るため、外へは公開しない。 */
function recordAnswer(
  item: ReviewSessionItem,
  answeredAt: Date,
  completedAt: Date | null,
): ReviewSessionItem {
  return new ReviewSessionItem(
    item.id,
    item.qid,
    item.position,
    item.dueAt,
    answeredAt,
    item.completedAt ?? completedAt,
    item.quizDueAt,
    item.isAccessible,
  );
}

/**
 * スマート復習の 1 回の取り組み。開始時点の対象を項目として固定する。
 * 進行中の復習セッションは 1 ユーザーにつき 1 つ（完了時刻が null のもの）。
 * 前日以前に開始したものは、次の開始で閉じて今日の対象で選び直す。
 */
export default class ReviewSession {
  constructor(
    private _id: bigint,
    private _uid: string,
    /** 開始日（日本時間）。 */
    private _studyDate: string,
    /** 対象の境界。復習期限がこれより前の問題を対象にした。 */
    private _dueBefore: Date,
    private _startedAt: Date,
    private _completedAt: Date | null,
    /** 初回の出題順。 */
    private _items: readonly ReviewSessionItem[],
  ) {}

  get id(): bigint {
    return this._id;
  }

  get uid(): string {
    return this._uid;
  }

  get studyDate(): string {
    return this._studyDate;
  }

  get dueBefore(): Date {
    return this._dueBefore;
  }

  get startedAt(): Date {
    return this._startedAt;
  }

  get completedAt(): Date | null {
    return this._completedAt;
  }

  get items(): readonly ReviewSessionItem[] {
    return this._items;
  }

  progress(now: Date): ReviewSessionProgress {
    return summarizeReviewSession(this._items, now);
  }

  /**
   * もう出せる問題がない（全問正解、または全問対象外）。解答を伴わずにこの状態になる
   * （残りの問題が削除された）場合があるため、閉じ忘れの判定に使う。
   */
  hasNothingLeft(now: Date): boolean {
    const { status } = this.progress(now);
    return status === "COMPLETED" || status === "EMPTY";
  }

  /**
   * 開始日（JST）が today より前か。日付が変わった復習セッションは閉じて今日の対象で選び直す。
   * @param today JST の学習日（YYYY-MM-DD）。ドメインは時計を読まないため呼び出し側が渡す。
   */
  isStartedBefore(today: string): boolean {
    // YYYY-MM-DD は文字列の順序が日付の順序と一致する。
    return this._studyDate < today;
  }

  /**
   * この復習セッションの項目への解答を反映する。正解で完了し、不正解・スルーは解答時刻だけを
   * 記録する（解き直しの時刻は問題の復習期限から読む）。
   * @param itemId この復習セッションの項目。リポジトリが項目から復習セッションを探すため、必ず含まれる。
   * @param today 解答時刻の JST の学習日（YYYY-MM-DD）。
   */
  answer(
    itemId: bigint,
    qid: string,
    judgement: number,
    answeredAt: Date,
    today: string,
  ): ReviewSessionAnswer {
    // 正しい Judgement か判断
    toReviewJudgement(judgement);

    const item = this._items.find((candidate) => candidate.id === itemId);
    if (!item) {
      throw new Error("Review session item does not belong to this session");
    }
    if (item.qid !== qid) return { kind: "REJECTED", reason: "QUIZ_MISMATCH" };

    const ignored = this.reasonToIgnore(item, today);
    if (ignored) return { kind: "IGNORED", reason: ignored };

    return this.apply(
      recordAnswer(item, answeredAt, judgement === CORRECT ? answeredAt : null),
      answeredAt,
    );
  }

  /**
   * 別モードで正解した問題の項目を完了にする。不正解では項目を変えないため、正解のときだけ呼ぶ。
   * @param today 解答時刻の JST の学習日（YYYY-MM-DD）。
   */
  completeByOtherMode(
    qid: string,
    answeredAt: Date,
    today: string,
  ): ReviewSessionAnswer {
    // 1 つの復習セッションに同じ問題は 1 回しか入らない（UNIQUE(session_id, quiz_id)）。
    const item = this._items.find((candidate) => candidate.qid === qid);
    if (!item) return { kind: "IGNORED", reason: "NO_MATCHING_ITEM" };

    const ignored = this.reasonToIgnore(item, today);
    if (ignored) return { kind: "IGNORED", reason: ignored };

    return this.apply(recordAnswer(item, answeredAt, answeredAt), answeredAt);
  }

  private reasonToIgnore(
    item: ReviewSessionItem,
    today: string,
  ): ReviewSessionIgnoredReason | null {
    if (this._completedAt !== null) return "CLOSED";
    if (this.isStartedBefore(today)) return "STARTED_BEFORE_TODAY";
    if (item.exclusion !== null) return "ITEM_EXCLUDED";
    if (item.isCompleted) return "ITEM_COMPLETED";
    return null;
  }

  private apply(
    answered: ReviewSessionItem,
    answeredAt: Date,
  ): ReviewSessionAnswer {
    const items = this._items.map((item) =>
      item.id === answered.id ? answered : item,
    );
    const { status } = summarizeReviewSession(items, answeredAt);
    return {
      kind: "APPLIED",
      item: answered,
      closedAt: status === "COMPLETED" ? answeredAt : null,
    };
  }
}

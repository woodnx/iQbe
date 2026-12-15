import ReviewSessionItem from "./ReviewSessionItem.js";

export type ReviewSessionItemStatus =
  | "UNANSWERED"
  | "RETRY_WAITING"
  | "RETRY_READY"
  | "COMPLETED"
  | "EXCLUDED";

/**
 * - READY: 今出せる項目がある。
 * - WAITING: 未完了は解き直しの待機中だけ。全問正解ではない。
 * - COMPLETED: 有効な項目が 1 件以上あり、すべて正解した。
 * - EMPTY: 有効な項目が無い（全問対象外）。達成扱いにしない。
 */
export type ReviewSessionStatus = "READY" | "WAITING" | "COMPLETED" | "EMPTY";

export type ReviewSessionProgress = Readonly<{
  /** 初回の出題順。 */
  items: ReadonlyArray<
    Readonly<{ item: ReviewSessionItem; status: ReviewSessionItemStatus }>
  >;
  /** 正解済みの有効な項目数。解答回数ではない。 */
  completedCount: number;
  /** 対象外を除いた項目数。 */
  validCount: number;
  status: ReviewSessionStatus;
  /** READY のときだけ持つ。 */
  nextItem: ReviewSessionItem | null;
  /** WAITING のときだけ持つ。次に出せるようになる時刻。 */
  nextAvailableAt: Date | null;
}>;

function statusOf(item: ReviewSessionItem, now: Date): ReviewSessionItemStatus {
  if (item.exclusion !== null) return "EXCLUDED";
  if (item.isCompleted) return "COMPLETED";
  if (item.lastAnsweredAt === null) return "UNANSWERED";
  const { retryDueAt } = item;
  // 問題の復習期限が読めない場合も、解き直しを出せなくならないよう今出せるものとする。
  return retryDueAt === null || retryDueAt.getTime() <= now.getTime()
    ? "RETRY_READY"
    : "RETRY_WAITING";
}

const byRetryDueAt = (a: ReviewSessionItem, b: ReviewSessionItem) =>
  (a.retryDueAt?.getTime() ?? 0) - (b.retryDueAt?.getTime() ?? 0) ||
  a.position - b.position;

/**
 * 回の進み具合と次に出す項目を決める。未解答を初回順に出し切ってから、
 * 再出題時刻を過ぎた解き直しを時刻の古い順に出す。不正解の直後に同じ問題が
 * 続かないよう、未解答が残る間は解き直しより未解答を優先する。
 * 今日の5問（#308）でも同じ規則を使えるよう、保存方法には依存しない。
 */
export function summarizeReviewSession(
  items: readonly ReviewSessionItem[],
  now: Date,
): ReviewSessionProgress {
  const ordered = [...items].sort((a, b) => a.position - b.position);
  const statuses = ordered.map((item) => ({
    item,
    status: statusOf(item, now),
  }));
  const withStatus = (status: ReviewSessionItemStatus) =>
    statuses.filter((entry) => entry.status === status).map(({ item }) => item);

  const validCount = statuses.filter(
    ({ status }) => status !== "EXCLUDED",
  ).length;
  const completedCount = withStatus("COMPLETED").length;
  const base = { items: statuses, completedCount, validCount };

  if (validCount === 0) {
    return { ...base, status: "EMPTY", nextItem: null, nextAvailableAt: null };
  }
  if (completedCount === validCount) {
    return {
      ...base,
      status: "COMPLETED",
      nextItem: null,
      nextAvailableAt: null,
    };
  }
  const nextItem =
    withStatus("UNANSWERED")[0] ??
    withStatus("RETRY_READY").sort(byRetryDueAt)[0];
  if (nextItem) {
    return { ...base, status: "READY", nextItem, nextAvailableAt: null };
  }
  const [firstWaiting] = withStatus("RETRY_WAITING").sort(byRetryDueAt);
  // 未完了の有効な項目は、未解答・解き直し可能・待機中のいずれか。
  if (!firstWaiting) throw new Error("Incomplete review session has no item");
  return {
    ...base,
    status: "WAITING",
    nextItem: null,
    nextAvailableAt: firstWaiting.retryDueAt,
  };
}

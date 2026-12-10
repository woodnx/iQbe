/**
 * - NONE: 今日の対象が初めから無い（対象なし）。完了とは区別する。
 * - IN_PROGRESS: 復習待ち問題が残っている。
 * - COMPLETED: 今日の対象が一つ以上あり、復習待ち問題が残っていない（今日の復習完了）。
 */
export type TodayReviewStatus = "NONE" | "IN_PROGRESS" | "COMPLETED";

export type TodayReview = Readonly<{
  status: TodayReviewStatus;
  /** 今日の対象の問題数（片付いた数 + 残り）。 */
  targetCount: number;
  /** 今日の対象のうち、復習待ちでなくなった問題数。 */
  resolvedCount: number;
  /** 今の復習待ち問題数。 */
  remainingCount: number;
  /** 今日の復習セッションに含まれない復習待ち問題数。復習セッションが無ければ 0。 */
  addedCount: number;
}>;

/**
 * 利用者に見せる「今日の復習」の進捗（GLOSSARY）。復習セッションの数や区切りには依存しない。
 * @param sessionQids 今日開始した復習セッションの、有効な項目の問題（A）。
 * @param dueQids 今の復習待ち問題。復習期限が今日の翌日 0 時より前のもの（B）。
 */
export function summarizeTodayReview(
  sessionQids: ReadonlySet<string>,
  dueQids: ReadonlySet<string>,
): TodayReview {
  const targetCount = new Set([...sessionQids, ...dueQids]).size;
  const remainingCount = dueQids.size;
  const status: TodayReviewStatus =
    targetCount === 0
      ? "NONE"
      : remainingCount === 0
        ? "COMPLETED"
        : "IN_PROGRESS";
  const addedCount =
    sessionQids.size === 0
      ? 0
      : [...dueQids].filter((qid) => !sessionQids.has(qid)).length;
  return {
    status,
    targetCount,
    resolvedCount: targetCount - remainingCount,
    remainingCount,
    addedCount,
  };
}

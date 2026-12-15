import type { SmartReviewItem } from "@/utils/api-types";

/**
 * 残りの問題をひと通り解く間の数え方。
 * ひと通りの始まりに残っていた項目を覚え、答えるたびに数える。周の数は持たない。
 *
 * 取得 API の応答だけでは、正解済みの項目をいつ正解したかが分からず、
 * 「始まりに何問残っていたか」を後から求められないため、画面の側で覚えておく。
 * 覚えた内容は画面の中だけに持つので、読み込み直すとその時点の残りから数え直す。
 */
export type ReviewRound = Readonly<{
  /** ひと通りの始まりに残っていた項目。 */
  itemIds: readonly string[];
  /** そのうち、この画面で答えた項目。 */
  answeredIds: readonly string[];
}>;

export type ReviewRoundPosition = Readonly<{
  /** 今の問題が、ひと通りの中で何問目か。 */
  number: number;
  /** ひと通りの問題数。 */
  total: number;
}>;

const isLeft = (item: SmartReviewItem) =>
  item.status !== "COMPLETED" && item.status !== "EXCLUDED";

/** 今残っている（正解済みでも対象外でもない）項目で、新しいひと通りを始める。 */
export function startReviewRound(
  items: readonly SmartReviewItem[],
): ReviewRound {
  return {
    itemIds: items.filter(isLeft).map((item) => item.itemId),
    answeredIds: [],
  };
}

/**
 * ひと通りの中で片付いた項目か。この画面で答えたものに加え、
 * 別のモードでの正解などで残りから外れたもの、応答から消えたもの（別の ReviewSession になった）も含める。
 * 含めないと、ひと通りがいつまでも終わらなくなる。
 */
function isDone(
  round: ReviewRound,
  itemId: string,
  items: readonly SmartReviewItem[],
): boolean {
  if (round.answeredIds.includes(itemId)) return true;
  const item = items.find((candidate) => candidate.itemId === itemId);
  return !item || !isLeft(item);
}

/**
 * 最新の応答に合わせる。まだひと通りが無い、またはひと通りを全部片付けたら、
 * 今の残りで次のひと通りを始める。それ以外はそのまま返す。
 */
export function syncReviewRound(
  round: ReviewRound | null,
  items: readonly SmartReviewItem[],
): ReviewRound {
  if (
    round === null ||
    round.itemIds.every((itemId) => isDone(round, itemId, items))
  ) {
    return startReviewRound(items);
  }
  return round;
}

/** 答えた項目を数える。ひと通りに入っていない項目や、2 回目の記録は数えない。 */
export function markReviewRoundAnswered(
  round: ReviewRound,
  itemId: string,
): ReviewRound {
  if (!round.itemIds.includes(itemId) || round.answeredIds.includes(itemId)) {
    return round;
  }
  return { ...round, answeredIds: [...round.answeredIds, itemId] };
}

/** 今の問題が、ひと通りの中で何問目か。片付いた項目の数 + 1。 */
export function reviewRoundPositionOf(
  round: ReviewRound,
  items: readonly SmartReviewItem[],
): ReviewRoundPosition {
  const total = round.itemIds.length;
  const done = round.itemIds.filter((itemId) =>
    isDone(round, itemId, items),
  ).length;
  return { number: Math.min(done + 1, total), total };
}

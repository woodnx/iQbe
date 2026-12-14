import type { SmartReviewItem } from "@/utils/api-types";
import { useState } from "react";
import {
  markReviewRoundAnswered,
  type ReviewRound,
  reviewRoundPositionOf,
  syncReviewRound,
} from "./reviewRound";

/**
 * 残りの問題をひと通り解く間、今が何問目かを数える。
 * 覚えるのは答えた記録だけで、ひと通りの始まりは表示のたびに最新の応答から決め直す（syncReviewRound）。
 */
export function useReviewRound() {
  const [round, setRound] = useState<ReviewRound | null>(null);

  return {
    /** 表示中の応答の項目から、今が何問目かを求める。 */
    positionOf: (items: readonly SmartReviewItem[]) =>
      reviewRoundPositionOf(syncReviewRound(round, items), items),
    /**
     * 解答を保存した（または拒否された解答を破棄して進んだ）ときに呼ぶ。
     * items は、その問題を出したときの応答の項目。
     */
    recordAnswer: (items: readonly SmartReviewItem[], itemId: string) =>
      setRound((current) =>
        markReviewRoundAnswered(syncReviewRound(current, items), itemId),
      ),
  };
}

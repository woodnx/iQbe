import type { SmartReviewItem } from "@/utils/api-types";
import { describe, expect, it } from "vitest";
import {
  markReviewRoundAnswered,
  type ReviewRound,
  reviewRoundPositionOf,
  startReviewRound,
  syncReviewRound,
} from "./reviewRound";

type Status = SmartReviewItem["status"];

const item = (itemId: string, status: Status): SmartReviewItem => ({
  itemId,
  qid: itemId,
  position: 0,
  dueAt: "2026-12-14T00:00:00.000Z",
  status,
  exclusion: null,
  retryDueAt: null,
});

/** "A:UNANSWERED B:COMPLETED" のような書き方から項目を作る。 */
const items = (spec: string) =>
  spec.split(" ").map((pair) => {
    const [itemId, status] = pair.split(":");
    return item(itemId, status as Status);
  });

/** 最新の応答に合わせてから、答えた項目を数える（画面の recordAnswer と同じ順）。 */
const answer = (
  round: ReviewRound | null,
  shown: readonly SmartReviewItem[],
  itemId: string,
) => markReviewRoundAnswered(syncReviewRound(round, shown), itemId);

const positionOf = (
  round: ReviewRound | null,
  current: readonly SmartReviewItem[],
) => reviewRoundPositionOf(syncReviewRound(round, current), current);

describe("ひと通りの数え方", () => {
  it("残り 5 問を、正解でも間違いでも答えるたびに数え、全部答えたら残りで数え直す", () => {
    let state = items(
      "A:UNANSWERED B:UNANSWERED C:UNANSWERED D:UNANSWERED E:UNANSWERED F:COMPLETED",
    );
    let round: ReviewRound | null = null;
    expect(positionOf(round, state)).toEqual({ number: 1, total: 5 });

    // A に正解
    round = answer(round, state, "A");
    state = items(
      "A:COMPLETED B:UNANSWERED C:UNANSWERED D:UNANSWERED E:UNANSWERED F:COMPLETED",
    );
    expect(positionOf(round, state)).toEqual({ number: 2, total: 5 });

    // B を間違える
    round = answer(round, state, "B");
    state = items(
      "A:COMPLETED B:RETRY_WAITING C:UNANSWERED D:UNANSWERED E:UNANSWERED F:COMPLETED",
    );
    expect(positionOf(round, state)).toEqual({ number: 3, total: 5 });

    // C・D に正解、E を間違える
    round = answer(round, state, "C");
    round = answer(round, state, "D");
    round = answer(round, state, "E");
    state = items(
      "A:COMPLETED B:RETRY_READY C:COMPLETED D:COMPLETED E:RETRY_WAITING F:COMPLETED",
    );
    // 5 問とも答えたので、残りの B・E で数え直す
    expect(positionOf(round, state)).toEqual({ number: 1, total: 2 });

    // B に正解
    round = answer(round, state, "B");
    state = items(
      "A:COMPLETED B:COMPLETED C:COMPLETED D:COMPLETED E:RETRY_READY F:COMPLETED",
    );
    expect(positionOf(round, state)).toEqual({ number: 2, total: 2 });
  });

  it("読み込み直したら（覚えた内容が無ければ）、その時点の残りから数え直す", () => {
    const state = items("A:COMPLETED B:RETRY_READY C:UNANSWERED D:UNANSWERED");
    expect(positionOf(null, state)).toEqual({ number: 1, total: 3 });
  });

  it("対象外の項目は数えない", () => {
    expect(startReviewRound(items("A:UNANSWERED B:EXCLUDED"))).toEqual({
      itemIds: ["A"],
      answeredIds: [],
    });
  });

  it("別のモードで正解して残りから外れた項目も、片付いたものとして数える", () => {
    let round: ReviewRound | null = null;
    const first = items("A:UNANSWERED B:UNANSWERED C:UNANSWERED");
    round = answer(round, first, "A");
    // B は演習で正解して完了になった
    const state = items("A:RETRY_WAITING B:COMPLETED C:UNANSWERED");
    expect(positionOf(round, state)).toEqual({ number: 3, total: 3 });
  });

  it("応答から消えた項目（別の ReviewSession になった）は片付いたものとし、全部消えたら数え直す", () => {
    let round: ReviewRound | null = null;
    round = answer(round, items("A:UNANSWERED B:UNANSWERED"), "A");
    const next = items("X:UNANSWERED Y:UNANSWERED Z:UNANSWERED");
    expect(positionOf(round, next)).toEqual({ number: 1, total: 3 });
  });

  it("同じ項目を 2 回記録しても、ひと通りに無い項目を記録しても数えない", () => {
    const state = items("A:UNANSWERED B:UNANSWERED");
    let round = startReviewRound(state);
    round = markReviewRoundAnswered(round, "A");
    round = markReviewRoundAnswered(round, "A");
    round = markReviewRoundAnswered(round, "X");
    expect(round.answeredIds).toEqual(["A"]);
  });

  it("番号は問題数を超えない", () => {
    const state = items("A:RETRY_READY");
    const round = markReviewRoundAnswered(startReviewRound(state), "A");
    expect(reviewRoundPositionOf(round, state)).toEqual({
      number: 1,
      total: 1,
    });
  });
});

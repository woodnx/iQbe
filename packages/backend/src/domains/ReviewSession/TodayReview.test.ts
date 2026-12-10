import { summarizeTodayReview } from "./TodayReview.js";

const set = (...qids: string[]) => new Set(qids);

describe("今日の復習の集計", () => {
  it("今日の対象が初めから無ければ、完了ではなく対象なし", () => {
    expect(summarizeTodayReview(set(), set())).toEqual({
      status: "NONE",
      targetCount: 0,
      resolvedCount: 0,
      remainingCount: 0,
      addedCount: 0,
    });
  });

  it("開始前は、復習待ち問題がそのまま今日の対象になる", () => {
    expect(summarizeTodayReview(set(), set("q1", "q2"))).toEqual({
      status: "IN_PROGRESS",
      targetCount: 2,
      resolvedCount: 0,
      remainingCount: 2,
      addedCount: 0,
    });
  });

  it("復習セッションの問題のうち、復習待ちでなくなったものを片付いた数に数える", () => {
    // q1 は正解して期限が先へ延びた。q2 は解き直し待ち、q3 は未解答。
    expect(
      summarizeTodayReview(set("q1", "q2", "q3"), set("q2", "q3")),
    ).toMatchObject({
      status: "IN_PROGRESS",
      targetCount: 3,
      resolvedCount: 1,
      remainingCount: 2,
    });
  });

  it("復習待ち問題が残っていなければ今日の復習完了", () => {
    expect(summarizeTodayReview(set("q1", "q2"), set())).toMatchObject({
      status: "COMPLETED",
      targetCount: 2,
      resolvedCount: 2,
      remainingCount: 0,
    });
  });

  it("完了後に別モードの不正解で復習待ちが増えると、完了から外れて分母も増える", () => {
    expect(summarizeTodayReview(set("q1", "q2"), set("q9"))).toEqual({
      status: "IN_PROGRESS",
      targetCount: 3,
      resolvedCount: 2,
      remainingCount: 1,
      addedCount: 1,
    });
  });

  it("片付いた問題が別モードの不正解で復習待ちに戻っても、後から増えた数には入れない", () => {
    expect(summarizeTodayReview(set("q1", "q2"), set("q1"))).toMatchObject({
      status: "IN_PROGRESS",
      targetCount: 2,
      resolvedCount: 1,
      addedCount: 0,
    });
  });
});

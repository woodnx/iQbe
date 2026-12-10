import ReviewSession, { type ReviewSessionAnswer } from "./index.js";
import ReviewSessionItem from "./ReviewSessionItem.js";

const WRONG = 0;
const CORRECT = 1;
const THROUGH = 2;

const TODAY = "2026-11-28";
const at = (time: string) => new Date(`${TODAY}T${time}+09:00`);
const DUE = at("06:00:00");

const unanswered = (position: number, isAccessible = true) =>
  new ReviewSessionItem(
    BigInt(position + 1),
    `q${position}`,
    position,
    DUE,
    null,
    null,
    // 開始時点の問題の復習期限。解答で FSRS が更新した値は、次に読むときに入る。
    DUE,
    isAccessible,
  );

const sessionOf = (
  items: ReviewSessionItem[],
  { studyDate = TODAY, completedAt = null as Date | null } = {},
) =>
  new ReviewSession(
    1n,
    "owner",
    studyDate,
    at("23:59:59"),
    at("07:00:00"),
    completedAt,
    items,
  );

/** APPLIED の項目を差し替えた復習セッション（保存して読み直した状態）を作る。 */
function saved(session: ReviewSession, answer: ReviewSessionAnswer) {
  if (answer.kind !== "APPLIED") throw new Error(`not applied: ${answer.kind}`);
  return sessionOf(
    session.items.map((item) =>
      item.id === answer.item.id ? answer.item : item,
    ),
    { completedAt: answer.closedAt },
  );
}

describe("ReviewSession.answer", () => {
  it("未解答の項目に正解すると完了し、残りがあれば閉じない", () => {
    const session = sessionOf([unanswered(0), unanswered(1)]);

    const answer = session.answer(1n, "q0", CORRECT, at("08:01:00"), TODAY);

    expect(answer).toMatchObject({ kind: "APPLIED", closedAt: null });
    if (answer.kind !== "APPLIED") return;
    expect(answer.item.lastAnsweredAt).toEqual(at("08:01:00"));
    expect(answer.item.completedAt).toEqual(at("08:01:00"));
  });

  it.each([
    ["不正解", WRONG],
    ["スルー", THROUGH],
  ])(
    "%sなら解答時刻だけを記録し、解き直しの時刻は問題の復習期限を使う",
    (_, judgement) => {
      const session = sessionOf([unanswered(0)]);

      const answer = session.answer(1n, "q0", judgement, at("08:02:00"), TODAY);

      expect(answer).toMatchObject({ kind: "APPLIED", closedAt: null });
      if (answer.kind !== "APPLIED") return;
      expect(answer.item.lastAnsweredAt).toEqual(at("08:02:00"));
      expect(answer.item.completedAt).toBeNull();
      expect(answer.item.retryDueAt).toEqual(answer.item.quizDueAt);
    },
  );

  it("最後の有効な項目に正解すると、解答時刻で閉じる。対象外の項目は待たない", () => {
    const session = sessionOf([unanswered(0), unanswered(1, false)]);

    expect(
      session.answer(1n, "q0", CORRECT, at("08:06:00"), TODAY),
    ).toMatchObject({ kind: "APPLIED", closedAt: at("08:06:00") });
  });

  it("同じ問題を不正解・スルー・正解と解いても、完了は 1 問分", () => {
    let session = sessionOf([unanswered(0), unanswered(1)]);
    session = saved(
      session,
      session.answer(1n, "q0", WRONG, at("08:00:00"), TODAY),
    );
    session = saved(
      session,
      session.answer(1n, "q0", THROUGH, at("08:01:00"), TODAY),
    );
    session = saved(
      session,
      session.answer(1n, "q0", CORRECT, at("08:02:00"), TODAY),
    );

    expect(session.progress(at("08:03:00"))).toMatchObject({
      completedCount: 1,
      validCount: 2,
      status: "READY",
    });
  });

  it("完了した項目に後から不正解が届いても、完了を取り消さない", () => {
    let session = sessionOf([unanswered(0), unanswered(1)]);
    session = saved(
      session,
      session.answer(1n, "q0", CORRECT, at("08:00:00"), TODAY),
    );

    expect(session.answer(1n, "q0", WRONG, at("08:00:05"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "ITEM_COMPLETED",
    });
  });

  it("閉じた復習セッションへ遅れて届いた解答は反映しない", () => {
    const session = sessionOf([unanswered(0)], {
      completedAt: at("08:06:00"),
    });

    expect(session.answer(1n, "q0", CORRECT, at("08:07:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "CLOSED",
    });
  });

  it("前日に開始した復習セッションへの解答は反映しない", () => {
    const session = sessionOf([unanswered(0)], { studyDate: "2026-11-27" });

    expect(session.answer(1n, "q0", CORRECT, at("00:10:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "STARTED_BEFORE_TODAY",
    });
  });

  it("閲覧できなくなった項目への解答は反映しない", () => {
    const session = sessionOf([unanswered(0, false)]);

    expect(session.answer(1n, "q0", CORRECT, at("08:00:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "ITEM_EXCLUDED",
    });
  });

  it("項目と問題が食い違う解答は拒否する", () => {
    const session = sessionOf([unanswered(0), unanswered(1)]);

    expect(session.answer(1n, "q1", CORRECT, at("08:00:00"), TODAY)).toEqual({
      kind: "REJECTED",
      reason: "QUIZ_MISMATCH",
    });
  });

  it("この復習セッションに無い項目や、範囲外の判定は受け付けない", () => {
    const session = sessionOf([unanswered(0)]);

    expect(() =>
      session.answer(9n, "q0", CORRECT, at("08:00:00"), TODAY),
    ).toThrow();
    expect(() => session.answer(1n, "q0", 3, at("08:00:00"), TODAY)).toThrow(
      RangeError,
    );
  });
});

describe("ReviewSession.completeByOtherMode", () => {
  it("同じ問題の未完了の項目を完了にし、最後なら閉じる", () => {
    let session = sessionOf([unanswered(0), unanswered(1)]);

    const first = session.completeByOtherMode("q1", at("08:05:00"), TODAY);
    expect(first).toMatchObject({ kind: "APPLIED", closedAt: null });
    if (first.kind !== "APPLIED") return;
    expect(first.item).toMatchObject({
      id: 2n,
      lastAnsweredAt: at("08:05:00"),
      completedAt: at("08:05:00"),
    });

    session = saved(session, first);
    expect(
      session.completeByOtherMode("q0", at("08:06:00"), TODAY),
    ).toMatchObject({ kind: "APPLIED", closedAt: at("08:06:00") });
  });

  it("この復習セッションに無い問題は何もしない", () => {
    const session = sessionOf([unanswered(0)]);

    expect(session.completeByOtherMode("q9", at("08:05:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "NO_MATCHING_ITEM",
    });
  });

  it("完了済みの項目、前日の復習セッションには反映しない", () => {
    let session = sessionOf([unanswered(0), unanswered(1)]);
    session = saved(
      session,
      session.answer(1n, "q0", CORRECT, at("08:00:00"), TODAY),
    );
    expect(session.completeByOtherMode("q0", at("08:05:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "ITEM_COMPLETED",
    });

    const yesterday = sessionOf([unanswered(0)], { studyDate: "2026-11-27" });
    expect(yesterday.completeByOtherMode("q0", at("08:05:00"), TODAY)).toEqual({
      kind: "IGNORED",
      reason: "STARTED_BEFORE_TODAY",
    });
  });
});

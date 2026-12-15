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

describe("ReviewSession.addRetryItem", () => {
  const completed = (position: number) =>
    new ReviewSessionItem(
      BigInt(position + 1),
      `q${position}`,
      position,
      DUE,
      at("08:00:00"),
      at("08:00:00"),
      DUE,
    );

  const addition = (overrides: Partial<{ qid: string; dueAt: Date }> = {}) => ({
    qid: "q9",
    isAccessible: true,
    answeredAt: at("08:10:00"),
    dueAt: at("08:11:00"),
    today: TODAY,
    ...overrides,
  });

  /** ADDED の項目を保存し、問題の今の復習期限と一緒に読み直した状態を作る。 */
  function withAdded(session: ReviewSession, quizDueAt: Date) {
    const added = session.addRetryItem(addition());
    if (added.kind !== "ADDED") throw new Error(`not added: ${added.kind}`);
    const { qid, position, dueAt, lastAnsweredAt } = added.item;
    return sessionOf([
      ...session.items,
      new ReviewSessionItem(
        99n,
        qid,
        position,
        dueAt,
        lastAnsweredAt,
        null,
        quizDueAt,
      ),
    ]);
  }

  it("入っていない問題を、間違えた時刻を解答時刻として末尾に足す", () => {
    const session = sessionOf([unanswered(0), unanswered(1)]);

    expect(session.addRetryItem(addition())).toEqual({
      kind: "ADDED",
      item: {
        qid: "q9",
        position: 2,
        dueAt: at("08:11:00"),
        lastAnsweredAt: at("08:10:00"),
      },
    });
  });

  it("出題順は、削除済み・閲覧不可も含めた最大の番号 + 1。項目が無ければ 0", () => {
    const deleted = new ReviewSessionItem(3n, null, 5, DUE, null, null);
    const session = sessionOf([unanswered(0), unanswered(1, false), deleted]);

    expect(session.addRetryItem(addition())).toMatchObject({
      item: { position: 6 },
    });
    expect(sessionOf([]).addRetryItem(addition())).toMatchObject({
      item: { position: 0 },
    });
  });

  it("足した項目は再表示の時刻まで再表示待ちで、時刻が来たら出る", () => {
    // 未解答の項目を出し切ったあとの状態で確かめる（未解答が残る間は未解答を先に出す）。
    const session = withAdded(sessionOf([completed(0)]), at("08:11:00"));

    const waiting = session.progress(at("08:10:30"));
    expect(waiting.status).toBe("WAITING");
    expect(waiting.nextAvailableAt).toEqual(at("08:11:00"));
    expect(waiting.items.at(-1)?.status).toBe("RETRY_WAITING");

    const ready = session.progress(at("08:11:00"));
    expect(ready.status).toBe("READY");
    expect(ready.nextItem?.qid).toBe("q9");
  });

  it("残りの項目がすべて削除された（まだ閉じていない）復習セッションにも足す", () => {
    const deleted = new ReviewSessionItem(1n, null, 0, DUE, null, null);
    const session = sessionOf([deleted]);
    expect(session.hasNothingLeft(at("08:10:00"))).toBe(true);

    expect(session.addRetryItem(addition())).toMatchObject({ kind: "ADDED" });
  });

  it.each([
    [
      "閉じた復習セッション",
      sessionOf([unanswered(0)], { completedAt: at("08:00:00") }),
      addition(),
      "CLOSED",
    ],
    [
      "前日に開始した復習セッション",
      sessionOf([unanswered(0)], { studyDate: "2026-11-27" }),
      addition(),
      "STARTED_BEFORE_TODAY",
    ],
    [
      "もう入っている問題",
      sessionOf([unanswered(0)]),
      addition({ qid: "q0" }),
      "ALREADY_IN_SESSION",
    ],
    [
      "再表示の時刻が対象の境界ちょうど",
      sessionOf([unanswered(0)]),
      addition({ dueAt: at("23:59:59") }),
      "DUE_AFTER_BOUNDARY",
    ],
  ] as const)("%sには足さない", (_, session, input, reason) => {
    expect(session.addRetryItem(input)).toEqual({ kind: "IGNORED", reason });
  });

  it("正解済み・閲覧不可の項目がある問題も、もう入っているものとして足さない", () => {
    const session = sessionOf([
      completed(0),
      unanswered(1, false),
      unanswered(2),
    ]);

    for (const qid of ["q0", "q1"]) {
      expect(session.addRetryItem(addition({ qid }))).toEqual({
        kind: "IGNORED",
        reason: "ALREADY_IN_SESSION",
      });
    }
  });

  it("本人が作成した問題でなければ足さない", () => {
    const session = sessionOf([unanswered(0)]);

    expect(
      session.addRetryItem({ ...addition(), isAccessible: false }),
    ).toEqual({ kind: "IGNORED", reason: "NOT_ACCESSIBLE" });
  });
});

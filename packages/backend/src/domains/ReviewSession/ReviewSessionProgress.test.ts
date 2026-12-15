import ReviewSessionItem from "./ReviewSessionItem.js";
import { summarizeReviewSession } from "./ReviewSessionProgress.js";

const at = (time: string) => new Date(`2026-11-28T${time}+09:00`);
const DUE = at("06:00:00");

/** 状態を指定して項目を作る。quizDueAt は問題の今の復習期限（解き直しの時刻に使う）。 */
const item = (
  position: number,
  state: {
    qid?: string | null;
    lastAnsweredAt?: Date | null;
    completedAt?: Date | null;
    quizDueAt?: Date | null;
    isAccessible?: boolean;
  } = {},
) =>
  new ReviewSessionItem(
    BigInt(position + 1),
    state.qid === undefined ? `q${position}` : state.qid,
    position,
    DUE,
    state.lastAnsweredAt ?? null,
    state.completedAt ?? null,
    state.quizDueAt ?? null,
    state.isAccessible ?? true,
  );

/** 不正解・スルーの後。問題の復習期限は FSRS により解答の 1 分後。 */
const retrying = (position: number, answeredAt: string, quizDueAt: string) =>
  item(position, {
    lastAnsweredAt: at(answeredAt),
    quizDueAt: at(quizDueAt),
  });

const completed = (position: number, answeredAt: string) =>
  item(position, {
    lastAnsweredAt: at(answeredAt),
    completedAt: at(answeredAt),
    // 正解すると問題の復習期限は数日先へ延びる。
    quizDueAt: at("23:00:00"),
  });

describe("スマート復習の進み具合", () => {
  it("解き直しが待機中だけなら WAITING で、問題の復習期限を過ぎると READY になり、全問正解で COMPLETED", () => {
    const firstRound = [
      retrying(0, "08:00:00", "08:01:00"),
      completed(1, "08:00:10"),
      retrying(2, "08:00:20", "08:01:20"),
    ];

    expect(summarizeReviewSession(firstRound, at("08:00:30"))).toMatchObject({
      completedCount: 1,
      validCount: 3,
      status: "WAITING",
      nextItem: null,
      nextAvailableAt: at("08:01:00"),
    });

    const ready = summarizeReviewSession(firstRound, at("08:01:00"));
    expect(ready.status).toBe("READY");
    expect(ready.nextItem?.position).toBe(0);

    const done = [
      completed(0, "08:01:05"),
      completed(1, "08:00:10"),
      completed(2, "08:01:25"),
    ];
    expect(summarizeReviewSession(done, at("08:02:00"))).toMatchObject({
      completedCount: 3,
      validCount: 3,
      status: "COMPLETED",
    });
  });

  it("未解答が残る間は、解き直せる項目より未解答を初回順に出す", () => {
    const items = [retrying(0, "08:00:00", "08:01:00"), item(1), item(2)];

    const progress = summarizeReviewSession(items, at("09:00:00"));

    expect(progress.nextItem?.position).toBe(1);
    expect(progress.items.map(({ status }) => status)).toEqual([
      "RETRY_READY",
      "UNANSWERED",
      "UNANSWERED",
    ]);
  });

  it("解き直しは、問題の復習期限の古い順に出す", () => {
    const items = [
      retrying(0, "08:00:30", "08:01:30"),
      retrying(1, "08:00:00", "08:01:00"),
    ];

    expect(
      summarizeReviewSession(items, at("08:05:00")).nextItem?.position,
    ).toBe(1);
  });

  it("別モードの解答で問題の復習期限が延びると、解き直しもそれに従って待つ", () => {
    // 8:00 に不正解。8:02 に別モードでも不正解で、期限は 8:03 に延びた。
    const items = [retrying(0, "08:00:00", "08:03:00")];

    expect(summarizeReviewSession(items, at("08:02:00"))).toMatchObject({
      status: "WAITING",
      nextAvailableAt: at("08:03:00"),
    });
  });

  it("解き直しの時刻は、解答済みで未完了の項目だけが持つ", () => {
    expect(item(0, { quizDueAt: at("08:01:00") }).retryDueAt).toBeNull();
    expect(completed(0, "08:00:00").retryDueAt).toBeNull();
    expect(retrying(0, "08:00:00", "08:01:00").retryDueAt).toEqual(
      at("08:01:00"),
    );
  });

  it("問題の復習期限が読めない解答済みの項目は、今解き直せるものとする", () => {
    const items = [item(0, { lastAnsweredAt: at("08:00:00") })];

    expect(summarizeReviewSession(items, at("08:00:10"))).toMatchObject({
      status: "READY",
      nextItem: { position: 0 },
    });
  });

  it("削除・閲覧不可の項目は分母から除き、残りに全問正解すれば完了する", () => {
    const items = [
      completed(0, "08:00:00"),
      item(1, { qid: null }),
      item(2, { qid: "q2", isAccessible: false }),
    ];

    const progress = summarizeReviewSession(items, at("08:01:00"));

    expect(progress).toMatchObject({
      completedCount: 1,
      validCount: 1,
      status: "COMPLETED",
    });
    expect(progress.items.map(({ item }) => item.exclusion)).toEqual([
      null,
      "DELETED",
      "INACCESSIBLE",
    ]);
  });

  it("全問が対象外なら達成ではなく対象なしとする", () => {
    const progress = summarizeReviewSession(
      [item(0, { qid: null }), item(1, { qid: null })],
      at("08:00:00"),
    );

    expect(progress).toMatchObject({
      completedCount: 0,
      validCount: 0,
      status: "EMPTY",
    });
  });

  it("未解答なのに完了している項目は作れない", () => {
    expect(() => item(0, { completedAt: at("08:00:00") })).toThrow(RangeError);
  });
});

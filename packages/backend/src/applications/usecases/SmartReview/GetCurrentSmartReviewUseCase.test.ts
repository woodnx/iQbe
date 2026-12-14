import { jst, MORNING, setUp, UID } from "./test-utils";

const setNow = (instant: Date) => vi.setSystemTime(instant);

describe("GetCurrentSmartReviewUseCase", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    setNow(MORNING);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("全問が削除された進行中の回は、達成ではなく対象なしとして返す", async () => {
    const {
      startSmartReviewUseCase,
      getCurrentSmartReviewUseCase,
      sessions,
      addState,
    } = setUp();
    addState("deleted", jst("2026-11-28T07:00:00"));
    await startSmartReviewUseCase.execute(UID);
    sessions.deleteQuiz("deleted");

    const result = await getCurrentSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;
    const { session: current } = result.data;

    expect(current).toMatchObject({
      status: "EMPTY",
      completedCount: 0,
      validCount: 0,
    });
    expect(current?.items[0]).toMatchObject({
      qid: null,
      status: "EXCLUDED",
      exclusion: "DELETED",
    });
  });

  it("取得は読み取り専用で、進行中の回が無くても作らない", async () => {
    const { getCurrentSmartReviewUseCase, sessions, addState } = setUp();
    addState("due", jst("2026-11-28T07:00:00"));

    const result = await getCurrentSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;
    expect(result.data).toEqual({
      session: null,
      today: {
        studyDate: "2026-11-28",
        status: "IN_PROGRESS",
        targetCount: 1,
        resolvedCount: 0,
        remainingCount: 1,
        addedCount: 0,
      },
    });
    expect(sessions.DB.size).toBe(0);
  });

  it("前日に開始した回は閉じずに、進行中ではないものとして返す", async () => {
    const {
      startSmartReviewUseCase,
      getCurrentSmartReviewUseCase,
      sessions,
      addState,
    } = setUp();
    addState("first", jst("2026-11-28T07:00:00"));
    const started = await startSmartReviewUseCase.execute(UID);
    if (!started.ok) throw started.error;

    setNow(jst("2026-11-29T07:00:00"));
    const result = await getCurrentSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;

    expect(result.data.session).toBeNull();
    // 前日の未完了分は、今日の復習待ち問題として数える。
    expect(result.data.today).toMatchObject({
      studyDate: "2026-11-29",
      status: "IN_PROGRESS",
      targetCount: 1,
      resolvedCount: 0,
    });
    // 取得は書き込まない（閉じるのは次の開始）。
    expect(
      sessions.DB.get(BigInt(started.data.session?.id ?? "0"))?.completedAt,
    ).toBeNull();
  });

  it("今日の復習完了の後に復習待ちが増えたら、完了から外し増えた数を示す", async () => {
    const {
      startSmartReviewUseCase,
      getCurrentSmartReviewUseCase,
      sessions,
      addState,
    } = setUp();
    addState("q1", jst("2026-11-28T07:00:00"));
    const started = await startSmartReviewUseCase.execute(UID);
    if (!started.ok) throw started.error;
    await sessions.close(BigInt(started.data.session?.id ?? "0"), MORNING);
    addState("q1", jst("2026-11-30T08:00:00"));
    // 自由演習で別の問題に不正解し、1 分後が期限になった。
    addState("q9", jst("2026-11-28T08:01:00"));

    const result = await getCurrentSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;

    expect(result.data).toEqual({
      session: null,
      today: {
        studyDate: "2026-11-28",
        status: "IN_PROGRESS",
        targetCount: 2,
        resolvedCount: 1,
        remainingCount: 1,
        addedCount: 1,
      },
    });
  });
});

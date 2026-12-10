import DuplicateActiveReviewSessionError from "@/domains/ReviewSession/DuplicateActiveReviewSessionError";
import { jst, MORNING, OTHER, setNow, setUp, UID } from "./test-utils";

describe("StartSmartReviewUseCase", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    setNow(MORNING);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("前日以前の復習残しと当日22時が期限の問題を朝に対象にし、翌日0時以降と未学習は含めない", async () => {
    const { startSmartReviewUseCase, addState } = setUp();
    addState("overdue", jst("2026-11-25T10:00:00"));
    addState("tonight", jst("2026-11-28T22:00:00"));
    addState("last-second", jst("2026-11-28T23:59:59"));
    addState("midnight", jst("2026-11-29T00:00:00"));
    addState("unlearned", null);
    addState("others", jst("2026-11-27T10:00:00"), OTHER);

    const result = await startSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;
    const { session } = result.data;

    expect(session?.items.map((item) => item.qid)).toEqual([
      "overdue",
      "tonight",
      "last-second",
    ]);
    expect(session).toMatchObject({
      studyDate: "2026-11-28",
      status: "READY",
      completedCount: 0,
      validCount: 3,
      nextItemId: session?.items[0]?.itemId,
    });
  });

  it("対象が 25 問なら 25 問すべてを、期限の古い順に固定する", async () => {
    const { startSmartReviewUseCase, addState } = setUp();
    for (let index = 0; index < 25; index++) {
      // 登録順と期限の順を逆にして、並べ替えを確かめる。
      addState(`q${index}`, new Date(MORNING.getTime() - index * 60_000));
    }

    const result = await startSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;
    const { session } = result.data;

    expect(session?.validCount).toBe(25);
    expect(session?.items.map((item) => item.position)).toEqual(
      Array.from({ length: 25 }, (_, index) => index),
    );
    expect(session?.items[0]?.qid).toBe("q24");
    expect(session?.items.at(-1)?.qid).toBe("q0");
  });

  it("対象が無ければ回を作らない", async () => {
    const { startSmartReviewUseCase, sessions, addState } = setUp();
    addState("tomorrow", jst("2026-11-29T09:00:00"));

    const result = await startSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;
    const { session } = result.data;

    expect(session).toEqual(null);
    expect(result.data.today).toMatchObject({ status: "NONE", targetCount: 0 });
    expect(sessions.DB.size).toBe(0);
  });

  it("進行中の回があれば、後から期限を迎えた問題を加えずに同じ回を返す", async () => {
    const { startSmartReviewUseCase, addState } = setUp();
    addState("first", jst("2026-11-28T07:00:00"));
    const resultStarted = await startSmartReviewUseCase.execute(UID);
    if (!resultStarted.ok) throw resultStarted.error;
    const { session: started } = resultStarted.data;

    addState("later", jst("2026-11-28T09:00:00"));
    const resultLater = await startSmartReviewUseCase.execute(UID);
    if (!resultLater.ok) throw resultLater.error;
    const { session: again } = resultLater.data;

    expect(again?.id).toBe(started?.id);
    expect(again?.items.map((item) => item.qid)).toEqual(["first"]);
  });

  it("日付が変わったら前日の回を閉じ、前日の未完了分も含めて今日の対象で選び直す", async () => {
    const { startSmartReviewUseCase, sessions, addState } = setUp();
    addState("first", jst("2026-11-28T07:00:00"));
    const resultStarted = await startSmartReviewUseCase.execute(UID);
    if (!resultStarted.ok) throw resultStarted.error;
    const { session: started } = resultStarted.data;

    setNow(jst("2026-11-29T07:00:00"));
    addState("next-day", jst("2026-11-29T06:00:00"));
    const resultNextDay = await startSmartReviewUseCase.execute(UID);
    if (!resultNextDay.ok) throw resultNextDay.error;
    const { session: nextDay, today } = resultNextDay.data;

    expect(nextDay?.id).not.toBe(started?.id);
    expect(nextDay).toMatchObject({ studyDate: "2026-11-29" });
    expect(nextDay?.items.map((item) => item.qid)).toEqual([
      "first",
      "next-day",
    ]);
    expect(sessions.DB.get(BigInt(started?.id ?? "0"))?.completedAt).toEqual(
      jst("2026-11-29T07:00:00"),
    );
    // 前日の進捗は今日の片付いた数へ付け替えない。
    expect(today).toEqual({
      studyDate: "2026-11-29",
      status: "IN_PROGRESS",
      targetCount: 2,
      resolvedCount: 0,
      remainingCount: 2,
      addedCount: 0,
    });
  });

  it("残りの問題がすべて削除された回は、同じ日でも閉じて選び直す", async () => {
    const { startSmartReviewUseCase, states, sessions, addState } = setUp();
    addState("deleted", jst("2026-11-28T07:00:00"));
    const resultStarted = await startSmartReviewUseCase.execute(UID);
    if (!resultStarted.ok) throw resultStarted.error;
    const { session: started } = resultStarted.data;
    // 問題の削除で、項目は SET NULL、学習状態は連鎖削除される（DB の外部キーと同じ）。
    sessions.deleteQuiz("deleted");
    states.DB.delete(JSON.stringify([UID, "deleted"]));

    addState("later", jst("2026-11-28T07:30:00"));
    const resultRestarted = await startSmartReviewUseCase.execute(UID);
    if (!resultRestarted.ok) throw resultRestarted.error;
    const { session: restarted } = resultRestarted.data;

    expect(restarted?.id).not.toBe(started?.id);
    expect(restarted?.items.map((item) => item.qid)).toEqual(["later"]);
    expect(sessions.DB.get(BigInt(started?.id ?? "0"))?.completedAt).toEqual(
      MORNING,
    );
  });

  it("今日の復習を終えた後は回を作らず、今日の復習完了を返す", async () => {
    const { startSmartReviewUseCase, sessions, addState } = setUp();
    addState("q1", jst("2026-11-28T07:00:00"));
    const resultStarted = await startSmartReviewUseCase.execute(UID);
    if (!resultStarted.ok) throw resultStarted.error;
    // 正解して回が閉じ、次の期限が先へ延びた状態（PR3 の解答処理の代わり）。
    await sessions.close(
      BigInt(resultStarted.data.session?.id ?? "0"),
      MORNING,
    );
    addState("q1", jst("2026-11-30T08:00:00"));

    const result = await startSmartReviewUseCase.execute(UID);
    if (!result.ok) throw result.error;

    expect(result.data).toEqual({
      session: null,
      today: {
        studyDate: "2026-11-28",
        status: "COMPLETED",
        targetCount: 1,
        resolvedCount: 1,
        remainingCount: 0,
        addedCount: 0,
      },
    });
    expect(sessions.DB.size).toBe(1);
  });

  it("同時開始に負けたときは、先に作られた進行中の回を返す", async () => {
    const { startSmartReviewUseCase, sessions, addState } = setUp();
    addState("due", jst("2026-11-28T07:00:00"));
    const resultWinner = await startSmartReviewUseCase.execute(UID);
    if (!resultWinner.ok) throw resultWinner.error;
    const { session: winner } = resultWinner.data;

    // 進行中の回を読んだ時点ではまだ無かった（相手の作成が未確定だった）状況を再現する。
    vi.spyOn(sessions, "findActiveByUid").mockResolvedValueOnce(null);
    const create = vi.spyOn(sessions, "create");

    const resultLoser = await startSmartReviewUseCase.execute(UID);
    if (!resultLoser.ok) throw resultLoser.error;
    const { session: loser } = resultLoser.data;

    await expect(create.mock.results[0]?.value).rejects.toBeInstanceOf(
      DuplicateActiveReviewSessionError,
    );
    expect(loser?.id).toBe(winner?.id);
    expect(sessions.DB.size).toBe(1);
  });
});

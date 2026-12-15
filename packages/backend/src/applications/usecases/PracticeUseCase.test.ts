import { MockTransactionManager } from "@/applications/shared/MockTransactionManager.js";
import History from "@/domains/History/index.js";
import Quiz from "@/domains/Quiz/index.js";
import LearningStepMinutes from "@/domains/UserPreference/LearningStepMinutes.js";
import UserPreference from "@/domains/UserPreference/index.js";
import UserQuizState from "@/domains/UserQuizState/index.js";
import { createReviewService } from "@/interfaces/factories/createReviewService.js";
import { InMemoryGrowthEventInfra } from "@/interfaces/infra/InMemory/GrowthEventInfra.js";
import { InMemoryHistoryInfra } from "@/interfaces/infra/InMemory/HistoryInfra.js";
import { InMemoryQuizInfra } from "@/interfaces/infra/InMemory/QuizInfra.js";
import { InMemoryReviewSessionInfra } from "@/interfaces/infra/InMemory/ReviewSessionInfra.js";
import { InMemoryUserPreferenceInfra } from "@/interfaces/infra/InMemory/UserPreferenceInfra.js";
import { InMemoryUserQuizStateInfra } from "@/interfaces/infra/InMemory/UserQuizStateInfra.js";
import PracticeUseCase from "./PracticeUseCase.js";

/** quizzes.qid の utf8mb4_unicode_ci と同じく、大文字・小文字を区別せずに探す。 */
class CaseInsensitiveQuizInfra extends InMemoryQuizInfra {
  async findByQid(qid: string) {
    const found = Object.values(this.DB).find(
      (quiz) => quiz.qid.toLowerCase() === qid.toLowerCase(),
    );
    return found ?? null;
  }
}

const UID = "owner";
const ATTEMPT_1 = "c382ab80-f895-42a7-9c36-1bba967ef26f";
const ATTEMPT_2 = "5b1e4c55-1a5d-4a32-9a37-6a1c3f0e8b11";
const ATTEMPT_3 = "0d4b6f0e-2d3b-4f4a-8a52-9b8b1ea2c7d2";

// 日本時間 2026-11-16 12:00:00
const NOON_JST = new Date("2026-11-16T03:00:00.000Z");
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function setUp() {
  const quizzes = new CaseInsensitiveQuizInfra();
  for (const qid of ["q1", "q2", "Ab"]) {
    quizzes.DB[qid] = Quiz.create(qid, "問題文", "答え", UID);
  }
  const histories = new InMemoryHistoryInfra();
  const states = new InMemoryUserQuizStateInfra();
  const growthEvents = new InMemoryGrowthEventInfra();
  const sessions = new InMemoryReviewSessionInfra(states);
  const preferences = new InMemoryUserPreferenceInfra();
  const useCase = new PracticeUseCase(
    new MockTransactionManager(),
    quizzes,
    histories,
    states,
    growthEvents,
    createReviewService(),
    sessions,
    preferences,
  );
  return {
    useCase,
    quizzes,
    histories,
    states,
    growthEvents,
    sessions,
    preferences,
  };
}

const setNow = (instant: Date) => vi.setSystemTime(instant);

describe("PracticeUseCase.addPractice", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    setNow(NOON_JST);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("初回の不正解は、直前の判定なし・イベントなし・当日 1 回目・学習中として確定する", async () => {
    const { useCase } = setUp();

    const result = await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    expect(result).toEqual({
      ok: true,
      data: {
        attemptId: "1",
        qid: "q1",
        judgement: 0,
        practicedAt: NOON_JST.toISOString(),
        outcome: {
          previousJudgement: null,
          review: {
            state: "LEARNING",
            nextReviewAt: new Date(NOON_JST.getTime() + MINUTE).toISOString(),
          },
          growthEvents: [],
          studyDate: "2026-11-16",
          dailyAttemptNumber: 1,
        },
      },
    });
  });

  it("不正解の 1 分後に正解すると、3 種類のイベントが成立し当日 2 回目になる", async () => {
    const { useCase } = setUp();
    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);
    setNow(new Date(NOON_JST.getTime() + MINUTE));

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_2);

    expect(result.ok && result.data.outcome).toMatchObject({
      previousJudgement: 0,
      growthEvents: ["FIRST_CORRECT", "REVENGE_SUCCESS", "REVIEW_SUCCESS"],
      dailyAttemptNumber: 2,
    });
  });

  it("同じ内容の再送は、日付が変わっても初回と同じ本文を返し、何も増やさない", async () => {
    const { useCase, histories, states, growthEvents } = setUp();
    const first = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    const retried = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);
    setNow(new Date(NOON_JST.getTime() + DAY));
    const retriedNextDay = await useCase.addPractice(
      UID,
      "q1",
      1,
      5,
      ATTEMPT_1,
    );

    expect(retried).toEqual(first);
    expect(retriedNextDay).toEqual(first);
    expect(histories.DB).toHaveLength(1);
    expect(growthEvents.DB.size).toBe(1);
    expect((await states.findByUidAndQid(UID, "q1"))?.reviewCount).toBe(1);
  });

  it.each([
    ["問題", "q2", 1, 5],
    ["判定", "q1", 0, 5],
    ["押し位置", "q1", 1, 6],
  ] as const)(
    "同じ clientAttemptId で %s を変えると競合になり、保存内容は変わらない",
    async (_, qid, judgement, pressedWord) => {
      const { useCase, histories, states } = setUp();
      await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);
      const savedHistories = [...histories.DB];
      const savedState = await states.findByUidAndQid(UID, "q1");

      const result = await useCase.addPractice(
        UID,
        qid,
        judgement,
        pressedWord,
        ATTEMPT_1,
      );

      expect(result).toMatchObject({
        ok: false,
        error: { code: "CLIENT_ATTEMPT_ID_CONFLICT" },
      });
      expect(histories.DB).toEqual(savedHistories);
      expect(await states.findByUidAndQid(UID, "q1")).toBe(savedState);
      expect(await states.findByUidAndQid(UID, "q2")).toBeNull();
    },
  );

  it("照合順序で同じ問題を指す qid は、保存値の qid にそろえて同じ解答として扱う", async () => {
    const { useCase } = setUp();

    const first = await useCase.addPractice(UID, "ab", 1, 5, ATTEMPT_1);
    const retried = await useCase.addPractice(UID, "ab", 1, 5, ATTEMPT_1);

    expect(first.ok && first.data.qid).toBe("Ab");
    expect(retried).toEqual(first);
  });

  it("同じ clientAttemptId の再送で、要求 qid が別の問題を指すと競合になる", async () => {
    const { useCase } = setUp();
    await useCase.addPractice(UID, "ab", 1, 5, ATTEMPT_1);

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "CLIENT_ATTEMPT_ID_CONFLICT" },
    });
  });

  it("存在しない問題は QUIZ_NOT_FOUND になり、何も保存されない", async () => {
    const { useCase, histories, states, growthEvents } = setUp();

    const result = await useCase.addPractice(UID, "missing", 1, 5, ATTEMPT_1);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "QUIZ_NOT_FOUND" },
    });
    expect(histories.DB).toHaveLength(0);
    expect(states.DB.size).toBe(0);
    expect(growthEvents.DB.size).toBe(0);
  });

  it("新しい解答には設定の版 1 を記録し、応答には版を含めない", async () => {
    const { useCase, histories } = setUp();

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    expect(histories.DB[0].reviewOutcome?.reviewSettingsVersion).toBe(1);
    expect(JSON.stringify(result)).not.toContain("ettingsVersion");
  });

  it("設定していない利用者の解答は、1 分で計算して履歴に 1 分を記録する", async () => {
    const { useCase, histories, states } = setUp();

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    expect(histories.DB[0].reviewOutcome?.learningStepMinutes).toBe(1);
    expect((await states.findByUidAndQid(UID, "q1"))?.nextReviewAt).toEqual(
      new Date(NOON_JST.getTime() + MINUTE),
    );
  });

  it("再表示を 10 分に設定した利用者の不正解は、10 分後が期限になり、履歴に 10 分を記録する", async () => {
    const { useCase, histories, states, preferences } = setUp();
    await preferences.save(
      UserPreference.default(UID).change({ learningStepMinutes: 10 }),
    );

    const result = await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    const tenMinutesLater = new Date(NOON_JST.getTime() + 10 * MINUTE);
    expect(result).toMatchObject({
      ok: true,
      data: {
        outcome: { review: { nextReviewAt: tenMinutesLater.toISOString() } },
      },
    });
    expect(histories.DB[0].reviewOutcome?.learningStepMinutes).toBe(10);
    expect((await states.findByUidAndQid(UID, "q1"))?.nextReviewAt).toEqual(
      tenMinutesLater,
    );
  });

  it("ほかの利用者の設定は使わない", async () => {
    const { useCase, histories, preferences } = setUp();
    await preferences.save(
      UserPreference.default("other").change({ learningStepMinutes: 10 }),
    );

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    expect(histories.DB[0].reviewOutcome?.learningStepMinutes).toBe(1);
  });

  it("2^53 を超える履歴 ID も、応答と成長イベントへ正確に渡る", async () => {
    const { useCase, histories, growthEvents } = setUp();
    histories.nextId = 9007199254740993n;

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    expect(result.ok && result.data.attemptId).toBe("9007199254740993");
    expect([...growthEvents.DB.values()].flat()[0].historyId).toBe(
      9007199254740993n,
    );
  });

  it("過去に正解した履歴（モード不明）がある問題を正解しても初正解にならず、状態は履歴から再生される", async () => {
    const { useCase, histories, states } = setUp();
    const yesterday = new Date(NOON_JST.getTime() - DAY);
    await histories.add(new History("q1", UID, 3, 0, yesterday, null));
    await histories.add(
      new History(
        "q1",
        UID,
        3,
        1,
        new Date(yesterday.getTime() + MINUTE),
        null,
      ),
    );

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    expect(result.ok && result.data.outcome?.growthEvents).not.toContain(
      "FIRST_CORRECT",
    );
    expect((await states.findByUidAndQid(UID, "q1"))?.reviewCount).toBe(3);
  });

  it("押し位置の識別: 同日の 2 回目は 2、翌日の初回は 1 として記録される", async () => {
    const { useCase, histories } = setUp();

    await useCase.addPractice(UID, "q1", 0, 50, ATTEMPT_1);
    setNow(new Date(NOON_JST.getTime() + MINUTE));
    await useCase.addPractice(UID, "q1", 1, 20, ATTEMPT_2);
    setNow(new Date(NOON_JST.getTime() + DAY));
    await useCase.addPractice(UID, "q1", 1, 30, ATTEMPT_3);

    expect(
      histories.DB.map((history) => ({
        pressedWord: history.pressedWordPosition,
        ...history.studyDayPlacement,
      })),
    ).toEqual([
      { pressedWord: 50, studyDate: "2026-11-16", dailyAttemptNumber: 1 },
      { pressedWord: 20, studyDate: "2026-11-16", dailyAttemptNumber: 2 },
      { pressedWord: 30, studyDate: "2026-11-17", dailyAttemptNumber: 1 },
    ]);
  });

  it.each([0, -1])(
    "当日初回の正解の押し位置 %i は、そのまま保存される",
    async (pressedWord) => {
      const { useCase, histories } = setUp();

      await useCase.addPractice(UID, "q1", 1, pressedWord, ATTEMPT_1);

      expect(histories.DB[0].pressedWordPosition).toBe(pressedWord);
      expect(histories.DB[0].studyDayPlacement?.dailyAttemptNumber).toBe(1);
    },
  );

  it("FSRS 接続前の履歴と同じ内容の再送は、確定結果なし（outcome: null）で成功する", async () => {
    const { useCase, histories } = setUp();
    await histories.add(new History("q1", UID, 5, 1, NOON_JST, ATTEMPT_1));

    const result = await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1);

    expect(result).toEqual({
      ok: true,
      data: {
        attemptId: "1",
        qid: "q1",
        judgement: 1,
        practicedAt: NOON_JST.toISOString(),
        outcome: null,
      },
    });
    expect(histories.DB).toHaveLength(1);
  });

  it("履歴が無いのに解答済みの状態があると、例外になり履歴を保存しない", async () => {
    const { useCase, histories, states } = setUp();
    const answered = createReviewService().scheduleReview(
      UserQuizState.create(UID, "q1"),
      1,
      NOON_JST,
      new LearningStepMinutes(1),
    );
    await states.findOrCreateForUpdate(UID, "q1");
    await states.save(answered);

    await expect(
      useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1),
    ).rejects.toThrow();
    expect(histories.DB).toHaveLength(0);
  });
});

describe("PracticeUseCase.addPractice とスマート復習", () => {
  const TODAY = "2026-11-16";
  const ATTEMPT_4 = "7a9e0c3d-6b1f-4e2a-9c8d-2f4b6a8c0e1d";

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    setNow(NOON_JST);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** q1・q2 の順に項目を持つ復習セッションを作り、qid ごとの itemId を返す。 */
  async function startSession(
    sessions: InMemoryReviewSessionInfra,
    {
      uid = UID,
      studyDate = TODAY,
      dueBefore = new Date(NOON_JST.getTime() + DAY),
    } = {},
  ) {
    const id = await sessions.create({
      uid,
      studyDate,
      dueBefore,
      startedAt: new Date(NOON_JST.getTime() - MINUTE),
      targets: ["q1", "q2"].map((qid) => ({ qid, dueAt: NOON_JST })),
    });
    const session = await sessions.findById(uid, id);
    if (!session) throw new Error("session not found");
    const itemId = (qid: string) => {
      const item = session.items.find((candidate) => candidate.qid === qid);
      if (!item) throw new Error(`no item for ${qid}`);
      return item.id;
    };
    return { id, q1: itemId("q1"), q2: itemId("q2") };
  }

  const itemOf = async (
    sessions: InMemoryReviewSessionInfra,
    id: bigint,
    qid: string,
    uid = UID,
  ) =>
    (await sessions.findById(uid, id))?.items.find((item) => item.qid === qid);

  it("項目への正解は、履歴に SMART_REVIEW と項目を残して完了にする", async () => {
    const { useCase, histories, sessions } = setUp();
    const started = await startSession(sessions);

    const result = await useCase.addPractice(
      UID,
      "q1",
      1,
      5,
      ATTEMPT_1,
      started.q1,
    );

    expect(result.ok).toBe(true);
    expect(histories.DB[0]).toMatchObject({
      mode: "SMART_REVIEW",
      reviewSessionItemId: started.q1,
    });
    expect(await itemOf(sessions, started.id, "q1")).toMatchObject({
      lastAnsweredAt: NOON_JST,
      completedAt: NOON_JST,
    });
    expect((await sessions.findById(UID, started.id))?.completedAt).toBeNull();
  });

  it("項目への不正解は解答時刻だけを記録し、解き直しは FSRS が決めた問題の期限になる", async () => {
    const { useCase, sessions } = setUp();
    const started = await startSession(sessions);

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1, started.q1);

    const item = await itemOf(sessions, started.id, "q1");
    expect(item).toMatchObject({ lastAnsweredAt: NOON_JST, completedAt: null });
    expect(item?.retryDueAt).toEqual(new Date(NOON_JST.getTime() + MINUTE));
  });

  it("再表示を 10 分に設定していれば、項目の解き直しは 10 分後になる", async () => {
    const { useCase, sessions, preferences } = setUp();
    await preferences.save(
      UserPreference.default(UID).change({ learningStepMinutes: 10 }),
    );
    const started = await startSession(sessions);

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1, started.q1);

    const item = await itemOf(sessions, started.id, "q1");
    expect(item?.retryDueAt).toEqual(
      new Date(NOON_JST.getTime() + 10 * MINUTE),
    );
  });

  it("最後の項目に正解すると、復習セッションを閉じる", async () => {
    const { useCase, sessions } = setUp();
    const started = await startSession(sessions);
    await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1, started.q1);
    setNow(new Date(NOON_JST.getTime() + MINUTE));

    await useCase.addPractice(UID, "q2", 1, 5, ATTEMPT_2, started.q2);

    expect((await sessions.findById(UID, started.id))?.completedAt).toEqual(
      new Date(NOON_JST.getTime() + MINUTE),
    );
  });

  it.each([
    ["他人の項目", (othersItemId: bigint) => othersItemId],
    ["存在しない項目", (othersItemId: bigint) => othersItemId + 1000n],
  ] as const)(
    "%sへの解答は REVIEW_SESSION_ITEM_NOT_FOUND で、履歴・成長イベント・学習の記録を残さない",
    async (_, itemIdOf) => {
      const { useCase, histories, states, growthEvents, sessions } = setUp();
      const others = await startSession(sessions, { uid: "other" });

      const result = await useCase.addPractice(
        UID,
        "q1",
        1,
        5,
        ATTEMPT_1,
        itemIdOf(others.q1),
      );

      expect(result).toMatchObject({
        ok: false,
        error: { code: "REVIEW_SESSION_ITEM_NOT_FOUND" },
      });
      expect(histories.DB).toHaveLength(0);
      expect(growthEvents.DB.size).toBe(0);
      // MySQL ではロック用に作った行も取り消される。メモリ上では未学習のまま残る。
      expect((await states.findByUidAndQid(UID, "q1"))?.reviewCount ?? 0).toBe(
        0,
      );
    },
  );

  it("項目と問題が食い違う解答は REVIEW_SESSION_ITEM_QUIZ_MISMATCH で、何も進めない", async () => {
    const { useCase, histories, states, growthEvents, sessions } = setUp();
    const started = await startSession(sessions);

    const result = await useCase.addPractice(
      UID,
      "q2",
      1,
      5,
      ATTEMPT_1,
      started.q1,
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "REVIEW_SESSION_ITEM_QUIZ_MISMATCH" },
    });
    expect(histories.DB).toHaveLength(0);
    expect(growthEvents.DB.size).toBe(0);
    expect((await states.findByUidAndQid(UID, "q2"))?.reviewCount ?? 0).toBe(0);
    expect(
      (await itemOf(sessions, started.id, "q1"))?.lastAnsweredAt,
    ).toBeNull();
  });

  it("同じ解答の再送では項目を二度進めず、項目を変えた再送は競合にする", async () => {
    const { useCase, histories, sessions } = setUp();
    const started = await startSession(sessions);
    const first = await useCase.addPractice(
      UID,
      "q1",
      0,
      5,
      ATTEMPT_1,
      started.q1,
    );
    setNow(new Date(NOON_JST.getTime() + 2 * MINUTE));

    const retried = await useCase.addPractice(
      UID,
      "q1",
      0,
      5,
      ATTEMPT_1,
      started.q1,
    );
    const changed = await useCase.addPractice(
      UID,
      "q1",
      0,
      5,
      ATTEMPT_1,
      started.q2,
    );
    const withoutItem = await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    expect(retried).toEqual(first);
    expect(histories.DB).toHaveLength(1);
    expect((await itemOf(sessions, started.id, "q1"))?.lastAnsweredAt).toEqual(
      NOON_JST,
    );
    for (const conflict of [changed, withoutItem]) {
      expect(conflict).toMatchObject({
        ok: false,
        error: { code: "CLIENT_ATTEMPT_ID_CONFLICT" },
      });
    }
  });

  it("別モードの正解は、今日の復習セッションの同じ問題を完了にし、最後なら閉じる", async () => {
    const { useCase, histories, sessions } = setUp();
    const started = await startSession(sessions);

    await useCase.addPractice(UID, "q2", 1, 5, ATTEMPT_1);
    expect(histories.DB[0]).toMatchObject({
      mode: "FREE",
      reviewSessionItemId: null,
    });
    expect((await itemOf(sessions, started.id, "q2"))?.completedAt).toEqual(
      NOON_JST,
    );

    setNow(new Date(NOON_JST.getTime() + MINUTE));
    await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_2);
    expect((await sessions.findById(UID, started.id))?.completedAt).toEqual(
      new Date(NOON_JST.getTime() + MINUTE),
    );
  });

  it("別モードの不正解では項目を変えない", async () => {
    const { useCase, sessions } = setUp();
    const started = await startSession(sessions);

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_1);

    expect(
      (await itemOf(sessions, started.id, "q1"))?.lastAnsweredAt,
    ).toBeNull();
  });

  it("前日の復習セッションの項目への解答は、履歴と学習状態に残し、項目は進めない", async () => {
    const { useCase, histories, states, sessions } = setUp();
    const started = await startSession(sessions, { studyDate: "2026-11-15" });

    const result = await useCase.addPractice(
      UID,
      "q1",
      1,
      5,
      ATTEMPT_1,
      started.q1,
    );

    expect(result.ok).toBe(true);
    expect(histories.DB[0]?.reviewSessionItemId).toBe(started.q1);
    expect((await states.findByUidAndQid(UID, "q1"))?.reviewCount).toBe(1);
    expect(
      (await itemOf(sessions, started.id, "q1"))?.lastAnsweredAt,
    ).toBeNull();
  });

  it("完了した項目に後から届いた不正解は、履歴に残し、完了は取り消さない", async () => {
    const { useCase, histories, sessions } = setUp();
    const started = await startSession(sessions);
    await useCase.addPractice(UID, "q1", 1, 5, ATTEMPT_1, started.q1);
    setNow(new Date(NOON_JST.getTime() + MINUTE));

    await useCase.addPractice(UID, "q1", 0, 5, ATTEMPT_4, started.q1);

    expect(histories.DB).toHaveLength(2);
    expect((await itemOf(sessions, started.id, "q1"))?.completedAt).toEqual(
      NOON_JST,
    );
  });

  describe("別モードで間違えた問題を、今の復習セッションに足す", () => {
    /** 復習セッションに入っていない問題 q3 と、他人が作成した問題 others を用意する。 */
    function setUpWithExtraQuizzes() {
      const context = setUp();
      context.quizzes.DB.q3 = Quiz.create("q3", "問題文", "答え", UID);
      context.quizzes.DB.others = Quiz.create(
        "others",
        "問題文",
        "答え",
        "someone",
      );
      return context;
    }

    it.each([
      ["不正解", 0],
      ["スルー", 2],
    ])(
      "%sなら、間違えた時刻を解答時刻として末尾に足し、再表示の時刻まで待たせる",
      async (_, judgement) => {
        const { useCase, sessions } = setUpWithExtraQuizzes();
        const started = await startSession(sessions);

        await useCase.addPractice(UID, "q3", judgement, 5, ATTEMPT_1);

        const session = await sessions.findById(UID, started.id);
        const added = session?.items.find((item) => item.qid === "q3");
        const oneMinuteLater = new Date(NOON_JST.getTime() + MINUTE);
        expect(added).toMatchObject({
          position: 2,
          dueAt: oneMinuteLater,
          lastAnsweredAt: NOON_JST,
          completedAt: null,
          quizDueAt: oneMinuteLater,
        });
        expect(session?.progress(NOON_JST).items.at(-1)?.status).toBe(
          "RETRY_WAITING",
        );
      },
    );

    it("同じ解答の再送でも、別の解答でも、項目は 1 つのまま", async () => {
      const { useCase, sessions } = setUpWithExtraQuizzes();
      const started = await startSession(sessions);

      await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_1);
      await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_1);
      setNow(new Date(NOON_JST.getTime() + 2 * MINUTE));
      await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_2);

      const session = await sessions.findById(UID, started.id);
      expect(session?.items.filter((item) => item.qid === "q3")).toHaveLength(
        1,
      );
    });

    it("足したあとに正解すると、その項目を片付ける", async () => {
      const { useCase, sessions } = setUpWithExtraQuizzes();
      const started = await startSession(sessions);
      await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_1);
      setNow(new Date(NOON_JST.getTime() + MINUTE));

      await useCase.addPractice(UID, "q3", 1, 5, ATTEMPT_2);

      expect((await itemOf(sessions, started.id, "q3"))?.completedAt).toEqual(
        new Date(NOON_JST.getTime() + MINUTE),
      );
    });

    it("再表示の時刻が対象の境界以降なら足さない", async () => {
      const { useCase, sessions } = setUpWithExtraQuizzes();
      // 23:50 に始めた復習セッションで、10 分後（翌日 0 時）に再表示する場合と同じ。
      const started = await startSession(sessions, {
        dueBefore: new Date(NOON_JST.getTime() + MINUTE),
      });

      await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_1);

      expect(await itemOf(sessions, started.id, "q3")).toBeUndefined();
    });

    it("他人が作成した問題、前日の復習セッション、正解では足さない", async () => {
      const { useCase, sessions } = setUpWithExtraQuizzes();
      const today = await startSession(sessions);
      await useCase.addPractice(UID, "others", 0, 5, ATTEMPT_1);
      await useCase.addPractice(UID, "q3", 1, 5, ATTEMPT_2);
      expect((await sessions.findById(UID, today.id))?.items).toHaveLength(2);

      const other = setUpWithExtraQuizzes();
      const yesterday = await startSession(other.sessions, {
        studyDate: "2026-11-15",
      });
      await other.useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_3);
      expect(
        (await other.sessions.findById(UID, yesterday.id))?.items,
      ).toHaveLength(2);
    });

    it("進行中の復習セッションが無ければ何もしない", async () => {
      const { useCase, sessions } = setUpWithExtraQuizzes();

      const result = await useCase.addPractice(UID, "q3", 0, 5, ATTEMPT_1);

      expect(result.ok).toBe(true);
      expect(sessions.DB.size).toBe(0);
    });
  });
});

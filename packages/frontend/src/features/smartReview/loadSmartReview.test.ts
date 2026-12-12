import type { SmartReview, TodayReview } from "@/utils/api-types";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSmartReview } from "./loadSmartReview";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  current: vi.fn(),
  byIds: vi.fn(),
}));

vi.mock("@/utils/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/client")>()),
  rpc: {
    api: {
      "smart-reviews": {
        $post: mocks.start,
        current: { $get: mocks.current },
      },
      quizzes: { "by-ids": { $get: mocks.byIds } },
    },
  },
}));

const today = (status: TodayReview["status"]): TodayReview => ({
  studyDate: "2026-12-11",
  status,
  targetCount: 3,
  resolvedCount: 1,
  remainingCount: status === "COMPLETED" ? 0 : 2,
  addedCount: 0,
});

/** qid の問題を出す READY の応答。 */
const ready = (qid: string): SmartReview => ({
  session: {
    id: "session-1",
    studyDate: "2026-12-11",
    startedAt: "2026-12-10T23:00:00.000Z",
    completedAt: null,
    serverTime: "2026-12-10T23:01:00.000Z",
    status: "READY",
    completedCount: 0,
    validCount: 1,
    nextItemId: `item-${qid}`,
    nextAvailableAt: null,
    items: [
      {
        itemId: `item-${qid}`,
        qid,
        position: 0,
        dueAt: "2026-12-11T00:00:00.000Z",
        status: "UNANSWERED",
        exclusion: null,
        retryDueAt: null,
      },
    ],
  },
  today: today("IN_PROGRESS"),
});

const noSession = (status: TodayReview["status"]): SmartReview => ({
  session: null,
  today: today(status),
});

const json = (body: unknown) => async () => Response.json(body);

beforeEach(() => {
  mocks.start.mockReset();
  mocks.current.mockReset();
  mocks.byIds
    .mockReset()
    .mockImplementation(async ({ query }: { query: { qids: string[] } }) =>
      Response.json(query.qids.map((qid) => ({ qid }))),
    );
});

describe("loadSmartReview", () => {
  it("画面を開いたら開始 API を呼び、出す問題の問題文を読む", async () => {
    mocks.start.mockImplementationOnce(json(ready("q1")));

    const step = await loadSmartReview("start");

    expect(step.view).toMatchObject({ kind: "QUIZ", quiz: { qid: "q1" } });
    expect(mocks.current).not.toHaveBeenCalled();
    expect(mocks.byIds).toHaveBeenCalledWith({ query: { qids: ["q1"] } });
  });

  it("保存後は取得 API だけを呼ぶ", async () => {
    mocks.current.mockImplementationOnce(json(noSession("COMPLETED")));

    const step = await loadSmartReview("current");

    expect(step.view).toEqual({ kind: "COMPLETED" });
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it("今日の復習が残っていて session が無ければ、開始 API を呼び直して続ける", async () => {
    mocks.current.mockImplementationOnce(json(noSession("IN_PROGRESS")));
    mocks.start.mockImplementationOnce(json(ready("q4")));

    const step = await loadSmartReview("current");

    expect(step.view).toMatchObject({ kind: "QUIZ", quiz: { qid: "q4" } });
    expect(mocks.start).toHaveBeenCalledOnce();
  });

  it("開始 API を呼び直しても session が無ければ、もう呼ばずに ERROR", async () => {
    mocks.current.mockImplementationOnce(json(noSession("IN_PROGRESS")));
    mocks.start.mockImplementation(json(noSession("IN_PROGRESS")));

    const step = await loadSmartReview("current");

    expect(step.view).toEqual({ kind: "ERROR" });
    expect(mocks.start).toHaveBeenCalledOnce();
  });

  it("問題文が読めなければ取得 API を呼び直し、次の問題を出す", async () => {
    mocks.start.mockImplementationOnce(json(ready("deleted")));
    mocks.current.mockImplementationOnce(json(ready("q2")));
    mocks.byIds.mockImplementationOnce(json([]));

    const step = await loadSmartReview("start");

    expect(step.view).toMatchObject({ kind: "QUIZ", quiz: { qid: "q2" } });
    expect(mocks.current).toHaveBeenCalledOnce();
  });

  it("呼び直しても同じ問題が読めなければ、繰り返さずに失敗する", async () => {
    mocks.start.mockImplementationOnce(json(ready("hidden")));
    mocks.current.mockImplementation(json(ready("hidden")));
    mocks.byIds.mockImplementation(json([]));

    await expect(loadSmartReview("start")).rejects.toThrow(
      "復習する問題を読み込めませんでした",
    );
    expect(mocks.current).toHaveBeenCalledOnce();
  });

  it("API の失敗はそのまま投げる（保存後なら再試行で進行だけをやり直す）", async () => {
    mocks.current.mockImplementationOnce(
      async () => new Response("unavailable", { status: 503 }),
    );

    await expect(loadSmartReview("current")).rejects.toMatchObject({
      status: 503,
    });
  });
});

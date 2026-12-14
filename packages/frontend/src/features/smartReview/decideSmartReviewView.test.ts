import type {
  SmartReview,
  SmartReviewItem,
  TodayReview,
} from "@/utils/api-types";
import { describe, expect, it } from "vitest";
import { decideSmartReviewView } from "./decideSmartReviewView";

type Session = NonNullable<SmartReview["session"]>;

const item = (overrides: Partial<SmartReviewItem> = {}): SmartReviewItem => ({
  itemId: "item-1",
  qid: "q1",
  position: 0,
  dueAt: "2026-12-11T00:00:00.000Z",
  status: "UNANSWERED",
  exclusion: null,
  retryDueAt: null,
  ...overrides,
});

const session = (overrides: Partial<Session> = {}): Session => ({
  id: "session-1",
  studyDate: "2026-12-11",
  startedAt: "2026-12-10T23:00:00.000Z",
  completedAt: null,
  serverTime: "2026-12-10T23:01:00.000Z",
  status: "READY",
  completedCount: 0,
  validCount: 1,
  nextItemId: "item-1",
  nextAvailableAt: null,
  items: [item()],
  ...overrides,
});

const today = (status: TodayReview["status"]): TodayReview => ({
  studyDate: "2026-12-11",
  status,
  targetCount: status === "NONE" ? 0 : 3,
  resolvedCount: status === "COMPLETED" ? 3 : 1,
  remainingCount: status === "COMPLETED" ? 0 : 2,
  addedCount: 0,
});

describe("decideSmartReviewView", () => {
  it("READY なら nextItemId の問題を出す", () => {
    const second = item({ itemId: "item-2", qid: "q2", position: 1 });
    const view = decideSmartReviewView(
      {
        session: session({ nextItemId: "item-2", items: [item(), second] }),
        today: today("IN_PROGRESS"),
      },
      true,
    );
    expect(view).toEqual({
      kind: "QUIZ",
      item: second,
      isRetry: false,
      items: [item(), second],
    });
  });

  it("RETRY_READY の問題には解き直しの印を付ける", () => {
    const view = decideSmartReviewView(
      {
        session: session({ items: [item({ status: "RETRY_READY" })] }),
        today: today("IN_PROGRESS"),
      },
      true,
    );
    expect(view).toMatchObject({ kind: "QUIZ", isRetry: true });
  });

  it.each([
    ["nextItemId の項目が無い", session({ nextItemId: "missing" })],
    ["nextItemId の問題が削除済み", session({ items: [item({ qid: null })] })],
  ])("READY でも %s なら ERROR", (_, readySession) => {
    expect(
      decideSmartReviewView(
        { session: readySession, today: today("IN_PROGRESS") },
        true,
      ),
    ).toEqual({ kind: "ERROR" });
  });

  it("WAITING なら、端末の時計ではなく serverTime からの差だけ待つ", () => {
    const view = decideSmartReviewView(
      {
        session: session({
          status: "WAITING",
          nextItemId: null,
          serverTime: "2026-12-10T23:01:48.000Z",
          nextAvailableAt: "2026-12-10T23:02:00.000Z",
        }),
        today: today("IN_PROGRESS"),
      },
      true,
    );
    expect(view).toEqual({ kind: "WAITING", waitMs: 12_000 });
  });

  it("WAITING で時刻を過ぎていれば待ち時間は 0", () => {
    const view = decideSmartReviewView(
      {
        session: session({
          status: "WAITING",
          serverTime: "2026-12-10T23:02:01.000Z",
          nextAvailableAt: "2026-12-10T23:02:00.000Z",
        }),
        today: today("IN_PROGRESS"),
      },
      true,
    );
    expect(view).toEqual({ kind: "WAITING", waitMs: 0 });
  });

  it("WAITING なのに nextAvailableAt が無ければ ERROR", () => {
    expect(
      decideSmartReviewView(
        {
          session: session({ status: "WAITING", nextAvailableAt: null }),
          today: today("IN_PROGRESS"),
        },
        true,
      ),
    ).toEqual({ kind: "ERROR" });
  });

  describe.each([
    ["session が null", null],
    [
      "session が COMPLETED",
      session({ status: "COMPLETED", nextItemId: null }),
    ],
    ["session が EMPTY", session({ status: "EMPTY", nextItemId: null })],
  ])("%s のときは today で決める", (_, closedSession) => {
    it("today が COMPLETED なら今日の復習完了", () => {
      expect(
        decideSmartReviewView(
          { session: closedSession, today: today("COMPLETED") },
          false,
        ),
      ).toEqual({ kind: "COMPLETED" });
    });

    it("today が NONE なら対象なし", () => {
      expect(
        decideSmartReviewView(
          { session: closedSession, today: today("NONE") },
          false,
        ),
      ).toEqual({ kind: "NONE" });
    });

    it("today が IN_PROGRESS で、開始 API をまだ呼んでいなければ呼び直す", () => {
      expect(
        decideSmartReviewView(
          { session: closedSession, today: today("IN_PROGRESS") },
          false,
        ),
      ).toEqual({ kind: "RESTART" });
    });

    it("today が IN_PROGRESS で、開始 API をもう呼んでいれば ERROR", () => {
      expect(
        decideSmartReviewView(
          { session: closedSession, today: today("IN_PROGRESS") },
          true,
        ),
      ).toEqual({ kind: "ERROR" });
    });
  });
});

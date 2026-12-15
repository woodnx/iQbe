import type { TodayReview } from "@/utils/api-types";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatRemaining, toWaitMinutes } from "./formatRemaining";
import { TodayReviewSummary } from "./components/TodayReviewCard";

const render = (
  today: TodayReview,
  retryWaitingCount?: number,
  waitMs?: number | null,
) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(TodayReviewSummary, {
        today,
        retryWaitingCount,
        waitMs,
        onStart: vi.fn(),
      }),
    ),
  );

const today = (overrides: Partial<TodayReview>): TodayReview => ({
  studyDate: "2026-12-11",
  status: "IN_PROGRESS",
  targetCount: 30,
  resolvedCount: 12,
  remainingCount: 18,
  addedCount: 0,
  ...overrides,
});

describe("TodayReviewSummary", () => {
  it("IN_PROGRESS では進み具合を割合で出し、続きから始められる", () => {
    const html = render(today({}));
    expect(html).toContain("40%");
    expect(html).toContain("12 / 30");
    expect(html).toContain("続ける");
    expect(html).not.toContain("演習で間違えた");
  });

  it("IN_PROGRESS では残りの問題数を添える", () => {
    const html = render(today({}));
    expect(html).toContain("残り 18 問");
    expect(html).not.toContain("再表示待ち");
  });

  it("1000 問の日も、割合と 3 桁区切りの数で出す", () => {
    const html = render(
      today({ targetCount: 1000, resolvedCount: 428, remainingCount: 572 }),
    );
    expect(html).toContain("42%");
    expect(html).toContain("428 / 1,000");
    expect(html).toContain("残り 572 問");
  });

  it("全部片付くまでは 100% と出さない", () => {
    const html = render(
      today({ targetCount: 1000, resolvedCount: 999, remainingCount: 1 }),
    );
    expect(html).toContain("99%");
    expect(html).not.toContain("100%");
  });

  it("再表示を待つ問題があれば、残りの内訳として添える", () => {
    const html = render(today({}), 2);
    expect(html).toContain("残り 18 問");
    expect(html).toContain("うち再表示待ち 2 問");
  });

  it("再表示を待っている間は、押せない「再表示待ち」ボタンにあと何分かを出す", () => {
    const html = render(today({}), 2, 125_000);
    expect(html).toMatch(
      /<button[^>]*disabled[^>]*>.*再表示待ち（あと 3 分）/s,
    );
    expect(html).not.toContain("続ける");
  });

  it("待ち時間が過ぎていれば「続ける」", () => {
    const html = render(today({}), 2, 0);
    expect(html).toContain("続ける");
    // 内訳の「うち再表示待ち 2 問」は残るので、ボタンの文言だけを確かめる。
    expect(html).not.toContain("再表示待ち（");
  });

  it("まだ 1 問も片付いていなければ「始める」", () => {
    const html = render(today({ resolvedCount: 0, remainingCount: 30 }));
    expect(html).toContain("始める");
    expect(html).not.toContain("続ける");
  });

  it("完了のあとに問題が増えたら、増えた理由と数を添える", () => {
    const html = render(
      today({
        targetCount: 32,
        resolvedCount: 30,
        remainingCount: 2,
        addedCount: 2,
      }),
    );
    expect(html).toContain("30 / 32");
    expect(html).toContain("演習で間違えた 2 問");
  });

  it("COMPLETED では押せないボタンで今日の復習完了と伝える", () => {
    const html = render(
      today({ status: "COMPLETED", resolvedCount: 30, remainingCount: 0 }),
    );
    expect(html).toContain("30 / 30");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>.*今日の復習完了/s);
    expect(html).toContain("おつかれさまでした");
  });

  it("NONE では押せないボタンで対象なしと伝え、空の演習を始めない", () => {
    const html = render(
      today({
        status: "NONE",
        targetCount: 0,
        resolvedCount: 0,
        remainingCount: 0,
      }),
    );
    expect(html).toMatch(
      /<button[^>]*disabled[^>]*>.*今日の復習対象はありません/s,
    );
    expect(html).not.toContain("始める");
    expect(html).toContain("解いた問題が復習の時期になると、ここに出ます");
  });
});

describe("formatRemaining", () => {
  it.each([
    [12_000, "0:12"],
    [11_001, "0:12"],
    [60_000, "1:00"],
    [125_000, "2:05"],
    [-1, "0:00"],
  ])("%i ミリ秒は %s", (ms, text) => {
    expect(formatRemaining(ms)).toBe(text);
  });
});

describe("toWaitMinutes", () => {
  it("分を切り上げ、1 分未満でも 1 分と数える", () => {
    expect(toWaitMinutes(1)).toBe(1);
    expect(toWaitMinutes(60_000)).toBe(1);
    expect(toWaitMinutes(60_001)).toBe(2);
    expect(toWaitMinutes(0)).toBe(1);
  });
});

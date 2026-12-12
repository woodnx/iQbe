import type { TodayReview } from "@/utils/api-types";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatRemaining } from "./formatRemaining";
import { TodayReviewSummary } from "./components/TodayReviewCard";

const render = (today: TodayReview) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(TodayReviewSummary, { today, onStart: vi.fn() }),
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
  it("IN_PROGRESS では進み具合と残りを出し、続きから始められる", () => {
    const html = render(today({}));
    expect(html).toContain("12 / 30");
    expect(html).toContain("40%");
    expect(html).toContain("残り 18 問");
    expect(html).toContain("続ける");
    expect(html).not.toContain("増えました");
  });

  it("まだ 1 問も片付いていなければ「始める」", () => {
    const html = render(today({ resolvedCount: 0, remainingCount: 30 }));
    expect(html).toContain("始める");
    expect(html).not.toContain("続ける");
  });

  it("完了のあとに問題が増えたら、増えた数を添える", () => {
    const html = render(
      today({
        targetCount: 32,
        resolvedCount: 30,
        remainingCount: 2,
        addedCount: 2,
      }),
    );
    expect(html).toContain("30 / 32");
    expect(html).toContain("あとから 2 問増えました");
  });

  it("COMPLETED では今日の復習完了と出し、始められない", () => {
    const html = render(
      today({ status: "COMPLETED", resolvedCount: 30, remainingCount: 0 }),
    );
    expect(html).toContain("30 / 30");
    expect(html).toContain("今日の復習完了");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>.*完了しました/s);
  });

  it("NONE では対象なしと出し、空の演習を始めない", () => {
    const html = render(
      today({
        status: "NONE",
        targetCount: 0,
        resolvedCount: 0,
        remainingCount: 0,
      }),
    );
    expect(html).toContain("今日の復習対象はありません");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>.*始める/s);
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

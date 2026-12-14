import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "@/hooks/usePreferences";
import { savePracticeSettings } from "./savePracticeSettings";

const mocks = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@mantine/notifications", () => ({
  notifications: { show: mocks.show },
}));

beforeEach(() => mocks.show.mockClear());

const saved = DEFAULT_PREFERENCES;

it("設定を変えていなければ、保存せずに始める", async () => {
  const save = vi.fn();
  await expect(
    savePracticeSettings({ saved, edited: saved, isLoaded: true, save }),
  ).resolves.toBe(true);
  expect(save).not.toHaveBeenCalled();
});

it("変えた項目だけを保存してから始める", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  const edited = { ...saved, practiceQuizCount: 20 };
  await expect(
    savePracticeSettings({ saved, edited, isLoaded: true, save }),
  ).resolves.toBe(true);
  expect(save).toHaveBeenCalledWith({ practiceQuizCount: 20 });
});

it("保存済みの値を読み終える前は保存しない", async () => {
  const save = vi.fn();
  const edited = { ...saved, practiceQuizCount: 20 };
  await expect(
    savePracticeSettings({ saved, edited, isLoaded: false, save }),
  ).resolves.toBe(true);
  expect(save).not.toHaveBeenCalled();
});

it("保存に失敗したら通知を出し、始めない", async () => {
  const save = vi.fn().mockRejectedValue(new Error("network"));
  const edited = { ...saved, thinkingCountdownSeconds: 3 };
  await expect(
    savePracticeSettings({ saved, edited, isLoaded: true, save }),
  ).resolves.toBe(false);
  expect(mocks.show).toHaveBeenCalledWith(
    expect.objectContaining({ color: "red" }),
  );
});

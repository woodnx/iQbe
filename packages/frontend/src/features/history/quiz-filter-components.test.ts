import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { PracticeStartModal } from "@/features/practice/components/PracticeStartModal";
import HistorySelectJudgement from "./components/HistorySelectJudgement";

const controls = vi.hoisted(() => ({
  start: undefined as undefined | (() => Promise<void>),
  save: vi.fn(),
  checks: [] as string[],
  selected: [] as { label: string; isSelect: boolean; onClick: () => void }[],
}));
vi.mock("@mantine/core", () => {
  const Container = ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children);
  const Checkbox = Object.assign(
    ({ value }: { value?: string }) => {
      if (value) controls.checks.push(value);
      return null;
    },
    { Group: Container },
  );
  return {
    Checkbox,
    Stack: Container,
    Collapse: Container,
    Divider: () => null,
    // 最後に描画されるボタン（演習を開始）の onClick を取っておく。
    Button: ({ onClick }: { onClick: () => Promise<void> }) => {
      controls.start = onClick;
      return null;
    },
  };
});
vi.mock("@/features/settings/components/PreferenceNumberInput", () => ({
  PreferenceNumberInput: () => null,
}));
vi.mock("@/hooks/usePreferences", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/hooks/usePreferences")>();
  return {
    ...actual,
    usePreferences: () => ({
      preferences: { ...actual.DEFAULT_PREFERENCES, practiceQuizCount: 20 },
      isLoaded: true,
    }),
    useUpdatePreferences: () => ({
      mutateAsync: controls.save,
      isPending: false,
    }),
  };
});
vi.mock("./components/HistorySelectButton", () => ({
  default: (props: (typeof controls.selected)[number]) => {
    controls.selected.push(props);
    return null;
  },
}));
beforeEach(() => {
  controls.start = undefined;
  controls.checks = [];
  controls.selected = [];
  controls.save.mockClear();
});
it.each([true, false])(
  "emits named practice filters with unanswered enabled=%s",
  async (isContainNA) => {
    const onTrain = vi.fn();
    const closeModal = vi.fn();
    renderToString(
      createElement(PracticeStartModal, {
        id: "practice",
        context: { closeModal } as never,
        innerProps: { isContainNA, onTrain },
      }),
    );
    await controls.start!();
    const expected = isContainNA
      ? ["wrong", "right", "through", "unanswered"]
      : ["wrong", "right", "through"];
    // 設定を変えていなければ保存せず、保存済みの問題数で始める。
    expect(onTrain).toHaveBeenCalledWith(expected, 20);
    expect(controls.save).not.toHaveBeenCalled();
    expect(controls.checks.sort()).toEqual([...expected].sort());
    expect(closeModal).toHaveBeenCalledWith("practice");
  },
);
it("selects and deselects history filters using names", () => {
  const onSelect = vi.fn();
  renderToString(
    createElement(HistorySelectJudgement, {
      judgements: ["wrong"],
      right: 1,
      wrong: 2,
      throgh: 3,
      onSelect,
    }),
  );
  expect(controls.selected.map((item) => item.isSelect)).toEqual([
    false,
    true,
    false,
  ]);
  controls.selected[0].onClick();
  expect(onSelect).toHaveBeenLastCalledWith(["wrong", "right"]);
  controls.selected[1].onClick();
  expect(onSelect).toHaveBeenLastCalledWith([]);
  controls.selected[2].onClick();
  expect(onSelect).toHaveBeenLastCalledWith(["wrong", "through"]);
});

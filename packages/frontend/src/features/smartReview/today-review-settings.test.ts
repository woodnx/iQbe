import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import TodayReviewCard from "./components/TodayReviewCard";

const mocks = vi.hoisted(() => ({
  editors: [] as Array<{ keys?: readonly string[]; onSaved?: () => void }>,
  close: vi.fn(),
}));
vi.mock("@mantine/core", () => {
  const Container = ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children);
  return {
    ActionIcon: ({
      children,
      "aria-label": label,
    }: {
      children?: ReactNode;
      "aria-label"?: string;
    }) => createElement("button", { "aria-label": label }, children),
    Badge: Container,
    Button: Container,
    Card: Container,
    Center: Container,
    Divider: () => null,
    Group: Container,
    Loader: () => null,
    Modal: Container,
    RingProgress: () => null,
    Stack: Container,
    Text: Container,
    ThemeIcon: Container,
    Title: Container,
  };
});
vi.mock("@mantine/hooks", () => ({
  useDisclosure: () => [true, { open: vi.fn(), close: mocks.close }],
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: undefined, isError: false }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/settings/components/SettingPreferences", () => ({
  PreferencesEditor: (props: (typeof mocks.editors)[number]) => {
    mocks.editors.push(props);
    return null;
  },
}));

beforeEach(() => {
  mocks.editors = [];
  mocks.close.mockClear();
});

it("設定ボタンから、シンキングタイムの秒数と再表示の分数だけを変えられ、保存したら閉じる", () => {
  const html = renderToString(createElement(TodayReviewCard));

  expect(html).toContain('aria-label="今日の復習の設定"');
  expect(mocks.editors).toHaveLength(1);
  expect(mocks.editors[0].keys).toEqual([
    "thinkingCountdownSeconds",
    "learningStepMinutes",
  ]);
  mocks.editors[0].onSaved?.();
  expect(mocks.close).toHaveBeenCalled();
});

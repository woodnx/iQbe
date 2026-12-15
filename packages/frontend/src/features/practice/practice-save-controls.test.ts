import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import FilteringModalButton from "@/features/filtering/components/FilteringModalButton";
import type { Quiz } from "@/utils/api-types";
import PracticeQuitModal from "./components/PracticeQuitModal";
import { PracticeQuizController } from "./components/PracticeQuizController";
import { PracticeSaveStatus } from "./components/PracticeSaveStatus";

const mocks = vi.hoisted(() => ({
  mobile: false,
  buttons: [] as Array<{
    children?: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }>,
  openFilter: vi.fn(),
}));
vi.mock("@mantine/core", () => {
  const Container = ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children);
  const Button = (props: {
    children?: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => {
    mocks.buttons.push(props);
    return createElement(
      "button",
      { disabled: props.disabled },
      props.children,
    );
  };
  return {
    Affix: Container,
    Alert: Container,
    Box: Container,
    alpha: (color: string) => color,
    Paper: Container,
    Group: Container,
    Loader: Container,
    Text: Container,
    Card: Container,
    Center: Container,
    Container,
    Modal: Container,
    Space: Container,
    Stack: Container,
    Button,
    ActionIcon: Button,
  };
});
vi.mock("@mantine/hooks", () => ({
  useDisclosure: () => [true, { open: vi.fn(), close: vi.fn() }],
  useElementSize: () => ({ ref: { current: null }, width: 0, height: 0 }),
}));
vi.mock("@mantine/modals", () => ({
  modals: { openContextModal: mocks.openFilter },
}));
vi.mock("@/contexts/isMobile", () => ({ useIsMobile: () => mocks.mobile }));
vi.mock("./components/PracticeTypewriteQuiz", () => ({
  PracticeTypewriteQuiz: () => null,
}));
vi.mock("./components/PracticeQuizInfo", () => ({
  PracticeQuizInfo: () => null,
}));
vi.mock("./components/PracticeQuizButton", () => ({
  PracticeQuizButton: (props: { disabled?: boolean; onClick?: () => void }) => {
    mocks.buttons.push(props);
    return createElement("button", { disabled: props.disabled });
  },
}));

beforeEach(() => {
  mocks.buttons = [];
  mocks.mobile = false;
  mocks.openFilter.mockClear();
  // 演習の編集ボタンが作成者の判定に使う
  vi.stubGlobal("localStorage", { getItem: () => null });
});

it("shows a retry action after a failure, and no retry while saving", () => {
  const retry = vi.fn();
  expect(
    renderToString(
      createElement(PracticeSaveStatus, { state: "idle", onRetry: retry }),
    ),
  ).toBe("");
  expect(
    renderToString(
      createElement(PracticeSaveStatus, { state: "saving", onRetry: retry }),
    ),
  ).toContain("保存しています");
  expect(mocks.buttons).toHaveLength(0);
  const failed = renderToString(
    createElement(PracticeSaveStatus, { state: "failed", onRetry: retry }),
  );
  expect(failed).toContain("もう一度保存する");
  expect(failed).toContain("解答を保持しています");
  expect(mocks.buttons).toHaveLength(1);
  expect(mocks.buttons[0].disabled).not.toBe(true);
  mocks.buttons[0].onClick!();
  expect(retry).toHaveBeenCalledOnce();
});

it.each([
  [400, "解答の内容が不正なため", "この解答を破棄して続ける"],
  [404, "この問題は削除されたため", "この解答を破棄して続ける"],
  [409, "同じ解答 ID で異なる解答が保存済みのため", "この解答を破棄して続ける"],
  [401, "ログインの有効期限が切れたため", "ログインし直す"],
] as const)(
  "shows the reason and only a discard action for an HTTP %i rejection",
  (status, message, action) => {
    const retry = vi.fn();
    const discard = vi.fn();
    const rejected = renderToString(
      createElement(PracticeSaveStatus, {
        state: "rejected",
        rejectedStatus: status,
        onRetry: retry,
        onDiscard: discard,
      }),
    );
    expect(rejected).toContain(message);
    expect(rejected).not.toContain("もう一度保存する");
    expect(mocks.buttons).toHaveLength(1);
    expect(mocks.buttons[0].children).toBe(action);
    mocks.buttons[0].onClick!();
    expect(discard).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
  },
);

it("disables all quiz recording controls while a save is unresolved", () => {
  const judge = vi.fn();
  renderToString(
    createElement(PracticeQuizController, {
      quiz: { qid: "q1", question: "Question", answer: "Answer" } as Quiz,
      scene: "quizzing",
      ignoreLimit: 3000,
      countLimit: 5000,
      disabled: true,
      onJudge: judge,
    }),
  );
  expect(mocks.buttons).toHaveLength(4);
  expect(mocks.buttons.every((button) => button.disabled)).toBe(true);
  mocks.buttons.forEach((button) => button.onClick?.());
  expect(judge).not.toHaveBeenCalled();
});

it.each([false, true])(
  "disables exit recording and filtering on mobile=%s",
  (mobile) => {
    mocks.mobile = mobile;
    const judge = vi.fn();
    renderToString(
      createElement(PracticeQuitModal, { disabled: true, onJudge: judge }),
    );
    const recording = mocks.buttons.filter(
      (button) => button.children !== "クイズに戻る",
    );
    expect(recording).toHaveLength(4);
    expect(recording.every((button) => button.disabled)).toBe(true);
    recording.forEach((button) => button.onClick?.());
    expect(judge).not.toHaveBeenCalled();
    mocks.buttons = [];
    renderToString(createElement(FilteringModalButton, { disabled: true }));
    expect(mocks.buttons).toHaveLength(1);
    expect(mocks.buttons[0].disabled).toBe(true);
    mocks.buttons[0].onClick!();
    expect(mocks.openFilter).not.toHaveBeenCalled();
  },
);

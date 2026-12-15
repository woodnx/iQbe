import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import FilteringContextModal from "./components/FilteringContextModal";
import FilteringModal from "./components/FilteringModal";
import FilteringModalButton from "./components/FilteringModalButton";

const mocks = vi.hoisted(() => ({
  openContextModal: vi.fn(),
  forms: [] as Array<{ initialMaxView?: number }>,
  buttons: [] as Array<{ onClick?: () => void }>,
}));
vi.mock("@mantine/core", () => {
  const Container = ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children);
  const Button = (props: { children?: ReactNode; onClick?: () => void }) => {
    mocks.buttons.push(props);
    return createElement("button", null, props.children);
  };
  return { Modal: Container, Button, ActionIcon: Button };
});
vi.mock("@mantine/hooks", () => ({
  useDisclosure: () => [true, { open: vi.fn(), close: vi.fn() }],
}));
vi.mock("@mantine/modals", () => ({
  modals: { openContextModal: mocks.openContextModal },
}));
vi.mock("@/contexts/isMobile", () => ({ useIsMobile: () => false }));
vi.mock("./components/FilteringForm", () => ({
  default: (props: { initialMaxView?: number }) => {
    mocks.forms.push(props);
    return null;
  },
}));

beforeEach(() => {
  mocks.openContextModal.mockClear();
  mocks.forms = [];
  mocks.buttons = [];
});

it("演習画面のモーダルは、問題数の初期値を FilteringForm に渡す", () => {
  renderToString(
    createElement(FilteringModal, {
      opened: true,
      initialMaxView: 20,
      onSubmit: vi.fn(),
    }),
  );

  expect(mocks.forms).toEqual([
    expect.objectContaining({ initialMaxView: 20 }),
  ]);
});

it("絞り込みボタンは、開いたモーダル経由で問題数の初期値を FilteringForm に渡す", () => {
  renderToString(createElement(FilteringModalButton, { initialMaxView: 20 }));
  mocks.buttons[0].onClick!();

  const { innerProps } = mocks.openContextModal.mock.calls[0][0];
  expect(innerProps).toMatchObject({ initialMaxView: 20 });

  renderToString(
    createElement(FilteringContextModal, {
      id: "filter",
      context: { closeModal: vi.fn() },
      innerProps,
    } as never),
  );
  expect(mocks.forms).toEqual([
    expect.objectContaining({ initialMaxView: 20 }),
  ]);
});

it("一覧画面の絞り込みボタンは初期値を指定しない（FilteringForm の 100 のまま）", () => {
  renderToString(createElement(FilteringModalButton));
  mocks.buttons[0].onClick!();

  expect(
    mocks.openContextModal.mock.calls[0][0].innerProps.initialMaxView,
  ).toBeUndefined();
});

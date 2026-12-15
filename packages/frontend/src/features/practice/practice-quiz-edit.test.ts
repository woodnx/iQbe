import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { Quiz } from "@/utils/api-types";
import { PracticeQuizController } from "./components/PracticeQuizController";

const mocks = vi.hoisted(() => ({
  mobile: false,
  pressButtonProps: [] as Array<{ w?: number }>,
  openContextModal: vi.fn(),
  infoProps: [] as Array<{
    onEdit?: () => void;
    answerImages?: { imageId: string }[];
  }>,
}));
vi.mock("@mantine/modals", () => ({
  modals: { openContextModal: mocks.openContextModal },
}));
vi.mock("./components/PracticeTypewriteQuiz", () => ({
  PracticeTypewriteQuiz: () => null,
}));
vi.mock("./components/PracticeQuizButton", () => ({
  PracticeQuizButton: (props: { w?: number }) => {
    mocks.pressButtonProps.push(props);
    return null;
  },
}));
vi.mock("@/contexts/isMobile", () => ({ useIsMobile: () => mocks.mobile }));
vi.mock("./components/PracticeQuizInfo", () => ({
  PracticeQuizInfo: (props: (typeof mocks.infoProps)[number]) => {
    mocks.infoProps.push(props);
    return null;
  },
}));

const quiz = {
  qid: "q1",
  question: "問題",
  answer: "答え",
  anotherAnswer: "別解",
  creatorId: "me",
  workbook: { wid: "w1" },
  tags: [{ label: "タグ" }],
} as Quiz;

const renderController = (target: Quiz) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(PracticeQuizController, {
        quiz: target,
        scene: "quizzing",
        ignoreLimit: 3000,
        countLimit: 5000,
        onJudge: vi.fn(),
      }),
    ),
  );

beforeEach(() => {
  mocks.openContextModal.mockClear();
  mocks.infoProps = [];
  mocks.pressButtonProps = [];
  mocks.mobile = false;
  vi.stubGlobal("localStorage", { getItem: () => "me" });
});

it("自分が作ったクイズなら、演習中に今の値で編集モーダルを開ける", () => {
  renderController(quiz);

  expect(mocks.infoProps[0].onEdit).toBeTypeOf("function");
  mocks.infoProps[0].onEdit?.();
  expect(mocks.openContextModal).toHaveBeenCalledWith(
    expect.objectContaining({
      modal: "quizEdit",
      innerProps: expect.objectContaining({
        qid: "q1",
        question: "問題",
        answer: "答え",
        anotherAnswer: "別解",
        wid: "w1",
        tags: ["タグ"],
      }),
    }),
  );
});

it("他の人が作ったクイズには編集ボタンを出さない", () => {
  renderController({ ...quiz, creatorId: "other" });

  expect(mocks.infoProps[0].onEdit).toBeUndefined();
});

it("クイズの答えの画像を、表示順のまま答え欄に渡す", () => {
  renderController({
    ...quiz,
    answerImages: [{ imageId: "a" }, { imageId: "b" }],
  });

  expect(mocks.infoProps[0].answerImages).toEqual([
    { imageId: "a" },
    { imageId: "b" },
  ]);
});

it("判定ボタンを、問題文と答えの枠の外で、常に画面下に固定する帯に入れる", () => {
  const html = renderController(quiz);
  const isolated = html.indexOf("isolation:isolate");
  const fixed = html.indexOf("position:fixed");

  expect(isolated).toBeGreaterThan(-1);
  // 画面下（スマホではナビゲーションの上）に固定し、左右はナビゲーションを除いた本文にそろえる
  expect(html).toContain("bottom:var(--app-shell-footer-offset, 0rem)");
  expect(html).toContain("left:var(--app-shell-navbar-offset, 0rem)");
  // 後ろの内容をぼかして見せる（背景は半透明）
  expect(html).toContain("rgba(242, 243, 244, 0.7)");
  expect(html).toContain("backdrop-filter:blur(6px)");
  expect(html).toContain("-webkit-backdrop-filter:blur(6px)");
  expect(fixed).toBeGreaterThan(isolated);
  // 〇・スルー・✕ の 3 つ（早押しボタンはこのテストでは描画しない）
  expect(html.slice(fixed).match(/<button/g)).toHaveLength(3);
});

it("スマホでは、画面下の帯が広く覆わないようボタンを小さくする", () => {
  renderController(quiz);
  expect(mocks.pressButtonProps.at(-1)?.w).toBe(280);

  mocks.mobile = true;
  renderController(quiz);
  expect(mocks.pressButtonProps.at(-1)?.w).toBe(175);
});

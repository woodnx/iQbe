import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { Quiz } from "@/utils/api-types";
import { PracticeQuizController } from "./components/PracticeQuizController";

const mocks = vi.hoisted(() => ({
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
  PracticeQuizButton: () => null,
}));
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

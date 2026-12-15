import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { Quiz } from "@/utils/api-types";
import QuizCard from "./QuizCard";

// 画像の取得やお気に入り・マイリストの通信は、この表示のテストでは使わない
vi.mock("./QuizImage", () => ({
  QuizImage: ({ imageId }: { imageId: string }) =>
    createElement("img", { "data-image-id": imageId }),
}));
vi.mock("./QuizFavoriteButton", () => ({ default: () => null }));
vi.mock("./QuizMylistButton", () => ({ default: () => null }));
vi.mock("./QuizDetailesMenu", () => ({ default: () => null }));

const quiz = {
  qid: "q1",
  question: "問題",
  answer: "答え",
  answerImages: [{ imageId: "a" }, { imageId: "b" }],
} as Quiz;

const render = (target: Quiz, isHidden = false) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(QuizCard, { index: 1, quiz: target, isHidden }),
    ),
  );

it("答えの下に「画像を表示」を出し、押すまで画像は描画しない（取得しない）", () => {
  const html = render(quiz);

  expect(html).toContain("画像を表示（2枚）");
  expect(html).not.toContain("data-image-id");
});

it("答えを隠しているときと、画像が無いときは「画像を表示」を出さない", () => {
  expect(render(quiz, true)).not.toContain("画像を表示");
  expect(render({ ...quiz, answerImages: [] })).not.toContain("画像を表示");
});

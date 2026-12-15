import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PracticeQuizInfo } from "./components/PracticeQuizInfo";

// 画像の取得やお気に入りの通信は、この表示のテストでは使わない
vi.mock("@/features/quiz/components/QuizImage", () => ({
  QuizImage: ({ alt, imageId }: { alt: string; imageId: string }) =>
    createElement("img", { alt, "data-image-id": imageId }),
}));
vi.mock("@/features/quiz/components/QuizFavoriteButton", () => ({
  default: () => null,
}));
vi.mock("@/features/quiz/components/QuizMylistButton", () => ({
  default: () => null,
}));

const render = (props: {
  visible: boolean;
  answerImages?: { imageId: string }[];
}) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(PracticeQuizInfo, {
        qid: "q1",
        answer: "答え",
        ...props,
      }),
    ),
  );

it("答えの画像を表示順に並べる", () => {
  const html = render({
    visible: true,
    answerImages: [{ imageId: "a" }, { imageId: "b" }],
  });

  expect(html.indexOf('data-image-id="a"')).toBeGreaterThan(-1);
  expect(html.indexOf('data-image-id="a"')).toBeLessThan(
    html.indexOf('data-image-id="b"'),
  );
  expect(html).toContain('alt="答えの画像 2"');
});

it("判定前は、画像も答えと一緒に Overlay の内側で描画しておく（隠している間に読み込む）", () => {
  const hidden = render({ visible: false, answerImages: [{ imageId: "a" }] });
  const shown = render({ visible: true, answerImages: [{ imageId: "a" }] });

  expect(hidden).toContain("mantine-Overlay-root");
  expect(hidden).toContain('data-image-id="a"');
  expect(shown).not.toContain("mantine-Overlay-root");
});

it("画像が無ければ、画像の欄を出さない", () => {
  expect(render({ visible: true })).not.toContain("mantine-ScrollArea-root");
});

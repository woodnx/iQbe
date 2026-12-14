import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { QuizPositionLabel } from "./components/QuizPositionLabel";
import type { ReviewRoundPosition } from "./reviewRound";

const render = (position: ReviewRoundPosition) =>
  renderToString(
    createElement(
      MantineProvider,
      null,
      createElement(QuizPositionLabel, { position }),
    ),
  );

it("「◯ / ◯ 問目」と出す", () => {
  const html = render({ number: 4, total: 1000 });
  expect(html).toContain(">4<");
  expect(html).toContain(" / 1,000 問目");
});

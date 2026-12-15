import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { QuizInput } from "@/utils/api-types";
import QuizEditModal from "./QuizEditModal";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  formProps: [] as Array<
    Record<string, unknown> & { onSubmit?: (v: QuizInput) => void }
  >,
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => ({}),
  useMutation: () => ({ mutate: mocks.mutate }),
}));
vi.mock("./QuizEditForm", () => ({
  default: (props: (typeof mocks.formProps)[number]) => {
    mocks.formProps.push(props);
    return null;
  },
}));

beforeEach(() => {
  mocks.mutate.mockReset();
  mocks.formProps = [];
});

it("フォームにない別解も送り返し、編集しても別解が消えない", () => {
  const closeModal = vi.fn();
  renderToString(
    createElement(QuizEditModal, {
      id: "edit",
      context: { closeModal } as never,
      innerProps: {
        qid: "q1",
        question: "問題",
        answer: "答え",
        anotherAnswer: "別解",
      },
    }),
  );

  // 別解はフォームの入力欄には渡さない
  expect(mocks.formProps[0]).not.toHaveProperty("anotherAnswer");
  mocks.formProps[0].onSubmit?.({ question: "新しい問題", answer: "答え" });

  expect(mocks.mutate).toHaveBeenCalledWith(
    {
      json: expect.objectContaining({
        question: "新しい問題",
        answer: "答え",
        anotherAnswer: "別解",
      }),
      param: { qid: "q1" },
    },
    expect.anything(),
  );
  expect(closeModal).toHaveBeenCalledWith("edit");
});

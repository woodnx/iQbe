import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { QuizInput } from "@/utils/api-types";
import QuizEditModal from "./QuizEditModal";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  queryClient: {},
  mutationOptions: undefined as
    | { onSuccess?: (data: unknown, variables: unknown) => Promise<void> }
    | undefined,
  fetchQuizzesByIds: vi.fn(),
  replaceQuizInCaches: vi.fn(),
  formProps: [] as Array<
    Record<string, unknown> & { onSubmit?: (v: QuizInput) => void }
  >,
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => mocks.queryClient,
  useMutation: (options: typeof mocks.mutationOptions) => {
    mocks.mutationOptions = options;
    return { mutate: mocks.mutate };
  },
}));
vi.mock("../quizCache", () => ({
  fetchQuizzesByIds: mocks.fetchQuizzesByIds,
  replaceQuizInCaches: mocks.replaceQuizInCaches,
}));
vi.mock("./QuizEditForm", () => ({
  default: (props: (typeof mocks.formProps)[number]) => {
    mocks.formProps.push(props);
    return null;
  },
}));

beforeEach(() => {
  mocks.mutate.mockReset();
  mocks.fetchQuizzesByIds.mockReset();
  mocks.replaceQuizInCaches.mockReset();
  mocks.formProps = [];
});

it("今の別解をフォームに渡し、フォームで書き換えた別解を送る", () => {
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

  expect(mocks.formProps[0]).toMatchObject({ anotherAnswer: "別解" });
  mocks.formProps[0].onSubmit?.({
    question: "問題",
    answer: "答え",
    anotherAnswer: "新しい別解",
  });

  expect(mocks.mutate).toHaveBeenCalledWith(
    {
      json: expect.objectContaining({ anotherAnswer: "新しい別解" }),
      param: { qid: "q1" },
    },
    expect.anything(),
  );
  expect(closeModal).toHaveBeenCalledWith("edit");
});

it("答えの画像は編集欄に渡し、フォームの値としては渡さない", () => {
  renderToString(
    createElement(QuizEditModal, {
      id: "edit",
      context: { closeModal: vi.fn() } as never,
      innerProps: {
        qid: "q1",
        question: "問題",
        answer: "答え",
        answerImages: [{ imageId: "a" }, { imageId: "b" }],
      },
    }),
  );

  const form = mocks.formProps[0];
  expect(form).not.toHaveProperty("answerImages");
  expect(
    (form.answerImagesEditor as { props: Record<string, unknown> }).props,
  ).toMatchObject({
    items: [{ id: "a" }, { id: "b" }],
    busy: false,
  });
});

it("保存できたら、サーバーから取り直した内容でキャッシュを差し替える", async () => {
  renderToString(
    createElement(QuizEditModal, {
      id: "edit",
      context: { closeModal: vi.fn() } as never,
      innerProps: { qid: "q1", question: "問題", answer: "答え" },
    }),
  );
  const fresh = { qid: "q1", question: "新しい問題" };
  mocks.fetchQuizzesByIds.mockResolvedValue([fresh]);

  await mocks.mutationOptions?.onSuccess?.(undefined, {
    param: { qid: "q1" },
    json: {},
  });

  expect(mocks.fetchQuizzesByIds).toHaveBeenCalledWith(["q1"]);
  expect(mocks.replaceQuizInCaches).toHaveBeenCalledWith(
    mocks.queryClient,
    fresh,
  );
});

it("取り直しに失敗しても、保存の成功は失敗にしない", async () => {
  renderToString(
    createElement(QuizEditModal, {
      id: "edit",
      context: { closeModal: vi.fn() } as never,
      innerProps: { qid: "q1", question: "問題", answer: "答え" },
    }),
  );
  mocks.fetchQuizzesByIds.mockRejectedValue(new Error("network"));

  await expect(
    mocks.mutationOptions?.onSuccess?.(undefined, {
      param: { qid: "q1" },
      json: {},
    }),
  ).resolves.toBeUndefined();
  expect(mocks.replaceQuizInCaches).not.toHaveBeenCalled();
});

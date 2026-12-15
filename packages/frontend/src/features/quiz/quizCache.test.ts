import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { Quiz } from "@/utils/api-types";
import {
  fetchQuizzesByIds,
  replaceQuizInCaches,
  shownQuizQueryKey,
} from "./quizCache";
import { quizImageQueryKey } from "./quizImages";

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/utils/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/client")>()),
  rpc: { api: { quizzes: { "by-ids": { $get: mocks.get } } } },
}));

const quiz = (qid: string, fields: Partial<Quiz> = {}) =>
  ({ qid, question: "古い問題", answer: "答え", ...fields }) as Quiz;

describe("replaceQuizInCaches", () => {
  it("クイズ一覧のキャッシュすべてで差し替え、ほかの問題とほかのキャッシュには触れない", () => {
    const client = new QueryClient();
    const practice = ["get", "/quizzes", { params: { query: {} } }];
    const resume = ["get", "/quizzes", "resume", 1, ["q1"]];
    const shown = shownQuizQueryKey("item:0");
    const image = quizImageQueryKey("img");
    const blob = new Blob(["x"]);
    client.setQueryData(practice, [quiz("q1"), quiz("q2")]);
    client.setQueryData(resume, [quiz("q1")]);
    client.setQueryData(shown, [quiz("q1")]);
    client.setQueryData(image, blob);
    client.setQueryData(["get", "/quizzes/size"], { size: 2 });

    const fresh = quiz("q1", {
      question: "新しい問題",
      tags: [{ label: "新しいタグ" }] as Quiz["tags"],
    });
    replaceQuizInCaches(client, fresh);

    expect(client.getQueryData<Quiz[]>(practice)).toEqual([
      { ...fresh, judgement: undefined },
      quiz("q2"),
    ]);
    expect(client.getQueryData<Quiz[]>(resume)?.[0].question).toBe(
      "新しい問題",
    );
    expect(client.getQueryData<Quiz[]>(shown)?.[0].tags).toEqual([
      { label: "新しいタグ" },
    ]);
    expect(client.getQueryData(image)).toBe(blob);
    expect(client.getQueryData(["get", "/quizzes/size"])).toEqual({ size: 2 });
  });

  it("履歴のように同じ問題が並ぶ一覧では、行ごとの judgement を残す", () => {
    const client = new QueryClient();
    const history = [
      "get",
      "/quizzes",
      { params: { query: { history: true } } },
    ];
    client.setQueryData(history, [
      quiz("q1", { judgement: 1 }),
      quiz("q1", { judgement: 0 }),
    ]);

    replaceQuizInCaches(
      client,
      quiz("q1", { question: "新しい問題", judgement: 2 }),
    );

    expect(
      client
        .getQueryData<Quiz[]>(history)
        ?.map(({ question, judgement }) => ({ question, judgement })),
    ).toEqual([
      { question: "新しい問題", judgement: 1 },
      { question: "新しい問題", judgement: 0 },
    ]);
  });
});

describe("fetchQuizzesByIds", () => {
  it("by-ids API で取得する", async () => {
    mocks.get.mockResolvedValue(Response.json([quiz("q1")]));

    expect(await fetchQuizzesByIds(["q1"])).toEqual([quiz("q1")]);
    expect(mocks.get).toHaveBeenCalledWith(
      { query: { qids: ["q1"] } },
      { init: { signal: undefined } },
    );
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { useAttemptSaver } from "./useAttemptSaver";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  notify: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/utils/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/client")>()),
  rpc: { api: { practice: { $post: mocks.save } } },
}));
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ navigate: mocks.navigate }),
}));
vi.mock("@mantine/notifications", () => ({
  notifications: { show: mocks.notify },
}));

type Saver = ReturnType<typeof useAttemptSaver<string>>;

const answer = { qid: "q1", judgement: 0, pressedWord: 3 };

beforeEach(() => {
  mocks.save
    .mockReset()
    .mockImplementation(async () => new Response(null, { status: 200 }));
  mocks.notify.mockReset();
  mocks.navigate.mockReset().mockResolvedValue(undefined);
});

// renderToString は再描画しないので、最初の描画で返った関数をそのまま使う。
// hook は状態を ref に持つため、これで連続した操作を確かめられる。
const renderSaver = () => {
  const callbacks = {
    onRecorded: vi.fn(),
    onSaved: vi.fn().mockResolvedValue(undefined),
    onDiscarded: vi.fn().mockResolvedValue(undefined),
  };
  let saver!: Saver;
  const Probe = () => {
    saver = useAttemptSaver<string>(callbacks);
    return null;
  };
  renderToString(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(Probe),
    ),
  );
  return { saver, ...callbacks };
};

it("sends the answer with a new attempt ID, then proceeds with its context", async () => {
  const { saver, onRecorded, onSaved } = renderSaver();
  await saver.record({ ...answer, reviewSessionItemId: "7" }, "next");
  expect(mocks.save).toHaveBeenCalledExactlyOnceWith({
    json: {
      ...answer,
      reviewSessionItemId: "7",
      clientAttemptId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    },
  });
  expect(onRecorded).toHaveBeenCalledExactlyOnceWith(
    { ...answer, reviewSessionItemId: "7" },
    "next",
  );
  expect(onSaved).toHaveBeenCalledExactlyOnceWith("next");
  expect(saver.hasPendingAttempt()).toBe(false);
});

it("resends the same attempt ID after an uncertain failure, and ignores other answers meanwhile", async () => {
  mocks.save.mockRejectedValueOnce(new Error("offline"));
  const { saver, onSaved } = renderSaver();
  await saver.record(answer, "first");
  expect(saver.hasPendingAttempt()).toBe(true);
  expect(onSaved).not.toHaveBeenCalled();
  await saver.record({ ...answer, judgement: 1 }, "second");
  expect(mocks.save).toHaveBeenCalledTimes(1);

  await saver.retry();
  expect(mocks.save).toHaveBeenCalledTimes(2);
  expect(mocks.save.mock.calls[1][0]).toEqual(mocks.save.mock.calls[0][0]);
  expect(onSaved).toHaveBeenCalledExactlyOnceWith("first");
});

it("retries only the progress when the answer is already saved", async () => {
  const { saver, onRecorded, onSaved } = renderSaver();
  onSaved.mockRejectedValueOnce(new Error("progress failed"));
  await saver.record(answer, "next");
  expect(mocks.notify).toHaveBeenCalledWith(
    expect.objectContaining({
      message: expect.stringContaining("解答は保存済み"),
    }),
  );
  await saver.retry();
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(onRecorded).toHaveBeenCalledTimes(1);
  expect(onSaved).toHaveBeenCalledTimes(2);
  expect(saver.hasPendingAttempt()).toBe(false);
});

it("does not resend a rejected answer, and proceeds only when it is discarded", async () => {
  mocks.save.mockImplementationOnce(async () =>
    Response.json(
      { code: "REVIEW_SESSION_ITEM_QUIZ_MISMATCH", message: "mismatch" },
      { status: 409 },
    ),
  );
  const { saver, onSaved, onDiscarded } = renderSaver();
  await saver.record(answer, "next");
  await saver.retry();
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(onSaved).not.toHaveBeenCalled();

  await saver.discard();
  expect(onDiscarded).toHaveBeenCalledExactlyOnceWith("next");
  expect(saver.hasPendingAttempt()).toBe(false);
});

it("moves to the login page on 401 instead of proceeding", async () => {
  mocks.save.mockImplementationOnce(async () =>
    Response.json(
      { title: "EXPIRED_TOKEN", type: "about:blank", status: 401, detail: "" },
      { status: 401 },
    ),
  );
  const { saver, onDiscarded } = renderSaver();
  await saver.record(answer, "next");
  await saver.discard();
  expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/login" });
  expect(onDiscarded).not.toHaveBeenCalled();
});

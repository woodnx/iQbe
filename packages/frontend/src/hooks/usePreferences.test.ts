import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PREFERENCES,
  pickPreferenceChanges,
  preferencesQueryKey,
  usePreferences,
  useUpdatePreferences,
} from "./usePreferences";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));
vi.mock("@/utils/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/client")>()),
  rpc: { api: { preferences: { $get: mocks.get, $patch: mocks.patch } } },
}));

const saved = {
  thinkingCountdownSeconds: 3,
  practiceQuizCount: 20,
  learningStepMinutes: 10,
};
let client: QueryClient;

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.get.mockReset();
  mocks.patch.mockReset();
});

const render = <T>(useHook: () => T): T => {
  let result: T | undefined;
  const Probe = () => {
    result = useHook();
    return null;
  };
  renderToString(
    createElement(QueryClientProvider, { client }, createElement(Probe)),
  );
  return result as T;
};

describe("pickPreferenceChanges", () => {
  it("変わった項目だけを返す", () => {
    expect(
      pickPreferenceChanges(DEFAULT_PREFERENCES, {
        ...DEFAULT_PREFERENCES,
        practiceQuizCount: 20,
      }),
    ).toEqual({ practiceQuizCount: 20 });
  });

  it("変わった項目が無ければ null（PATCH は空の変更を受け付けない）", () => {
    expect(
      pickPreferenceChanges(DEFAULT_PREFERENCES, { ...DEFAULT_PREFERENCES }),
    ).toBeNull();
  });
});

describe("usePreferences", () => {
  it("既定値はバックエンドと同じ（5 秒・100 問・1 分）", () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      thinkingCountdownSeconds: 5,
      practiceQuizCount: 100,
      learningStepMinutes: 1,
    });
  });

  it("読み込み中は既定値を返す", () => {
    mocks.get.mockReturnValue(new Promise(() => {}));

    expect(render(usePreferences)).toEqual({
      preferences: DEFAULT_PREFERENCES,
      isLoaded: false,
    });
  });

  it("読み終えたら保存済みの値を返す", () => {
    client.setQueryData(preferencesQueryKey, saved);

    expect(render(usePreferences)).toEqual({
      preferences: saved,
      isLoaded: true,
    });
  });
});

describe("useUpdatePreferences", () => {
  it("変わった項目だけを送り、保存後の値でキャッシュを置き換える", async () => {
    client.setQueryData(preferencesQueryKey, DEFAULT_PREFERENCES);
    mocks.patch.mockResolvedValue(
      new Response(JSON.stringify(saved), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const { mutateAsync } = render(useUpdatePreferences);
    await mutateAsync({ thinkingCountdownSeconds: 3 });

    expect(mocks.patch).toHaveBeenCalledWith({
      json: { thinkingCountdownSeconds: 3 },
    });
    expect(client.getQueryData(preferencesQueryKey)).toEqual(saved);
  });
});

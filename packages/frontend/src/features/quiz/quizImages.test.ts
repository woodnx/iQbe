import { afterEach, describe, expect, it, vi } from "vitest";
import type { Quiz } from "@/utils/api-types";
import { QUIZZES_QUERY_KEY } from "@/utils/queryCache";
import {
  acceptQuizImageFiles,
  bindObjectUrl,
  checkQuizImageFile,
  fetchQuizImage,
  MAX_QUIZ_IMAGE_BYTES,
  quizImageQueryKey,
  updateAnswerImages,
  uploadAnswerImages,
} from "./quizImages";

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/utils/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/client")>()),
  rpc: {
    api: {
      quizzes: { ":qid": { images: { ":imageId": { $get: mocks.get } } } },
    },
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  mocks.get.mockReset();
});

const png = (name = "a.png", size = 10) =>
  ({ name, type: "image/png", size }) as File;

describe("checkQuizImageFile", () => {
  it("上限枚数・形式・サイズの順に確かめ、問題なければ null", () => {
    expect(checkQuizImageFile(png(), 0)).toBeNull();
    expect(checkQuizImageFile(png(), 3)).toBeNull();
    expect(checkQuizImageFile(png(), 4)).toBe("画像は 4 枚まで追加できます");
    expect(checkQuizImageFile({ type: "image/svg+xml", size: 10 }, 0)).toMatch(
      /PNG・JPEG・GIF・WebP/,
    );
    expect(
      checkQuizImageFile(png("a.png", MAX_QUIZ_IMAGE_BYTES + 1), 0),
    ).toMatch(/4 MB/);
    expect(
      checkQuizImageFile(png("a.png", MAX_QUIZ_IMAGE_BYTES), 0),
    ).toBeNull();
  });
});

describe("acceptQuizImageFiles", () => {
  it("上限までのファイルだけを受け入れ、同じ案内は 1 回だけ返す", () => {
    const files = ["1", "2", "3", "4"].map((name) => png(name));

    const result = acceptQuizImageFiles(files, 1);

    expect(result.accepted.map((file) => file.name)).toEqual(["1", "2", "3"]);
    expect(result.problems).toEqual(["画像は 4 枚まで追加できます"]);
    expect(acceptQuizImageFiles([png("5"), png("6")], 4)).toEqual({
      accepted: [],
      problems: ["画像は 4 枚まで追加できます"],
    });
  });

  it("形式の合わないファイルは除き、残りは受け入れる", () => {
    const svg = { name: "x.svg", type: "image/svg+xml", size: 1 } as File;

    const result = acceptQuizImageFiles([svg, png("2")], 0);

    expect(result.accepted.map((file) => file.name)).toEqual(["2"]);
    expect(result.problems).toHaveLength(1);
  });
});

describe("uploadAnswerImages", () => {
  const run = async (
    files: File[],
    currentCount: number,
    upload = async (file: File) => ({ imageId: file.name }),
  ) => {
    const uploaded: string[] = [];
    const added: string[] = [];
    const problems: string[] = [];
    await uploadAnswerImages(files, currentCount, {
      upload: async (file) => {
        uploaded.push(file.name);
        return upload(file);
      },
      onAdded: (image) => added.push(image.imageId),
      onProblem: (message) => problems.push(message),
    });
    return { uploaded, added, problems };
  };

  it("選んだ順に 1 枚ずつ送る", async () => {
    let active = 0;
    let maxActive = 0;
    const result = await run([png("1"), png("2"), png("3")], 0, async (f) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await Promise.resolve();
      active--;
      return { imageId: f.name };
    });

    expect(result.added).toEqual(["1", "2", "3"]);
    expect(maxActive).toBe(1);
  });

  it("上限に達したら残りを送らない", async () => {
    const result = await run([png("1"), png("2"), png("3")], 2);

    expect(result.uploaded).toEqual(["1", "2"]);
    expect(result.problems).toEqual(["画像は 4 枚まで追加できます"]);
  });

  it("形式の合わないファイルは飛ばして、残りを送る", async () => {
    const svg = { name: "x.svg", type: "image/svg+xml", size: 1 } as File;
    const result = await run([svg, png("2")], 0);

    expect(result.uploaded).toEqual(["2"]);
    expect(result.problems).toHaveLength(1);
  });

  it("送信に失敗したファイルは数えず、続きを送る", async () => {
    const result = await run([png("1"), png("2"), png("3")], 2, async (f) => {
      if (f.name === "1") throw new Error("network");
      return { imageId: f.name };
    });

    // 1 枚目の失敗は数えないので、2・3 枚目で上限の 4 枚に達する
    expect(result.added).toEqual(["2", "3"]);
    expect(result.problems).toEqual(["1 を追加できませんでした"]);
  });
});

describe("updateAnswerImages", () => {
  it("指定したクイズの画像だけを書き換え、画像が無いクイズは空として扱う", () => {
    const quizzes = [
      { qid: "q1", answerImages: [{ imageId: "a" }] },
      { qid: "q2" },
    ] as Quiz[];

    expect(
      updateAnswerImages(quizzes, "q2", (images) => [
        ...images,
        { imageId: "b" },
      ]),
    ).toEqual([
      { qid: "q1", answerImages: [{ imageId: "a" }] },
      { qid: "q2", answerImages: [{ imageId: "b" }] },
    ]);
    expect(updateAnswerImages(undefined, "q1", () => [])).toBeUndefined();
  });
});

describe("quizImageQueryKey", () => {
  it("クイズ一覧のキャッシュのキーで始まらない（一覧の書き換えで Blob を壊さない）", () => {
    const key = quizImageQueryKey("a");
    expect(key.slice(0, QUIZZES_QUERY_KEY.length)).not.toEqual([
      ...QUIZZES_QUERY_KEY,
    ]);
  });
});

describe("bindObjectUrl", () => {
  it("URL を作って渡し、後片付けで解放してから undefined を渡す", () => {
    const createObjectURL = vi.fn(() => "blob:1");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    const onUrl = vi.fn();
    const blob = new Blob(["x"]);

    const cleanup = bindObjectUrl(blob, onUrl);

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(onUrl).toHaveBeenLastCalledWith("blob:1");
    expect(revokeObjectURL).not.toHaveBeenCalled();
    cleanup();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:1");
    expect(onUrl).toHaveBeenLastCalledWith(undefined);
  });
});

describe("fetchQuizImage", () => {
  it("認証付きの RPC で取得し、Blob を返す", async () => {
    mocks.get.mockResolvedValue(
      new Response(new Uint8Array([1, 2]), {
        headers: { "content-type": "image/png" },
      }),
    );

    const blob = await fetchQuizImage("q1", "img");

    expect(mocks.get).toHaveBeenCalledWith(
      { param: { qid: "q1", imageId: "img" } },
      { init: { signal: undefined } },
    );
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(
      new Uint8Array([1, 2]),
    );
  });

  it("失敗したら API のエラーを投げる", async () => {
    mocks.get.mockResolvedValue(
      Response.json(
        {
          title: "NOT_FOUND",
          type: "about:blank",
          status: 404,
          detail: "Quiz image not found.",
        },
        { status: 404 },
      ),
    );

    await expect(fetchQuizImage("q1", "img")).rejects.toMatchObject({
      status: 404,
    });
  });
});

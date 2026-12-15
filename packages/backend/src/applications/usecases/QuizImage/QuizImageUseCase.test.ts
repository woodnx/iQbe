import Quiz from "@/domains/Quiz/index.js";
import { MAX_QUIZ_IMAGE_BYTES } from "@/domains/QuizImage/index.js";
import { InMemoryQuizImageInfra } from "@/interfaces/infra/InMemory/QuizImageInfra.js";
import { InMemoryQuizImageStorage } from "@/interfaces/infra/InMemory/QuizImageStorage.js";
import { InMemoryQuizInfra } from "@/interfaces/infra/InMemory/QuizInfra.js";
import { MockTransactionManager } from "../../shared/MockTransactionManager.js";
import { AddQuizImageUseCase } from "./AddQuizImageUseCase.js";
import { DeleteQuizImageUseCase } from "./DeleteQuizImageUseCase.js";
import { GetQuizImageUseCase } from "./GetQuizImageUseCase.js";

const OWNER = "owner";
const png = (marker = 0) =>
  new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, marker]);

const setup = async () => {
  const quizzes = new InMemoryQuizInfra();
  const images = new InMemoryQuizImageInfra();
  const storage = new InMemoryQuizImageStorage();
  await quizzes.save(Quiz.create("q1", "問題", "答え", OWNER));
  await quizzes.save(Quiz.create("q2", "問題", "答え", OWNER));
  return {
    images,
    storage,
    add: new AddQuizImageUseCase(
      new MockTransactionManager(),
      quizzes,
      images,
      storage,
    ),
    get: new GetQuizImageUseCase(quizzes, images, storage),
    remove: new DeleteQuizImageUseCase(quizzes, images, storage),
  };
};

describe("AddQuizImageUseCase", () => {
  it("末尾に追加し、ファイルを保存して、判定した形式を記録する", async () => {
    const { add, images, storage } = await setup();

    const first = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(1),
    });
    const second = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(2),
    });

    expect([first.position, second.position]).toEqual([0, 1]);
    expect(first.mimeType).toBe("image/png");
    expect(first.fileName).toBe(`${first.imageId}.png`);
    expect(storage.files.get(first.fileName)).toEqual(png(1));
    expect(
      (await images.findByQid("q1", "answer")).map((image) => image.imageId),
    ).toEqual([first.imageId, second.imageId]);
  });

  it("他人のクイズと存在しないクイズは、どちらも 404 にして何も保存しない", async () => {
    const { add, images, storage } = await setup();

    for (const command of [
      { qid: "q1", uid: "someone-else" },
      { qid: "missing", uid: OWNER },
    ])
      await expect(
        add.execute({ ...command, role: "answer", bytes: png() }),
      ).rejects.toMatchObject({ status: 404 });

    expect(images.DB).toHaveLength(0);
    expect(storage.files.size).toBe(0);
  });

  it("画像でないファイルと大きすぎるファイルは 400 にする", async () => {
    const { add, storage } = await setup();
    const svg = new TextEncoder().encode("<svg xmlns=");
    const tooLarge = new Uint8Array(MAX_QUIZ_IMAGE_BYTES + 1);
    tooLarge.set(png());

    for (const bytes of [svg, tooLarge])
      await expect(
        add.execute({ qid: "q1", uid: OWNER, role: "answer", bytes }),
      ).rejects.toMatchObject({ status: 400 });
    expect(storage.files.size).toBe(0);
  });

  it("1 問 4 枚までで、5 枚目は 400 になる。上限は問題ごとに数える", async () => {
    const { add, storage } = await setup();
    for (let i = 0; i < 4; i++)
      await add.execute({
        qid: "q1",
        uid: OWNER,
        role: "answer",
        bytes: png(),
      });

    await expect(
      add.execute({ qid: "q1", uid: OWNER, role: "answer", bytes: png() }),
    ).rejects.toMatchObject({ status: 400 });
    expect(storage.files.size).toBe(4);
    await expect(
      add.execute({ qid: "q2", uid: OWNER, role: "answer", bytes: png() }),
    ).resolves.toBeDefined();
  });

  it("削除で空いた番号は使わず、最後の画像の後ろに追加する", async () => {
    const { add, remove } = await setup();
    const first = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });
    await add.execute({ qid: "q1", uid: OWNER, role: "answer", bytes: png() });
    await remove.execute({ qid: "q1", imageId: first.imageId, uid: OWNER });

    const added = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });
    expect(added.position).toBe(2);
  });

  it("DB への登録に失敗したら、書いたファイルを消してエラーを返す", async () => {
    const { add, images, storage } = await setup();
    vi.spyOn(images, "save").mockRejectedValue(new Error("db down"));

    await expect(
      add.execute({ qid: "q1", uid: OWNER, role: "answer", bytes: png() }),
    ).rejects.toThrow("db down");
    expect(storage.files.size).toBe(0);
  });
});

describe("GetQuizImageUseCase", () => {
  it("作成者には画像の中身と形式を返す", async () => {
    const { add, get } = await setup();
    const image = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(7),
    });

    expect(
      await get.execute({ qid: "q1", imageId: image.imageId, uid: OWNER }),
    ).toEqual({ bytes: png(7), mimeType: "image/png" });
  });

  it("他人・別の問題の qid・ファイルの欠落は、すべて 404 にする", async () => {
    const { add, get, storage } = await setup();
    const image = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });

    await expect(
      get.execute({ qid: "q1", imageId: image.imageId, uid: "someone-else" }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      get.execute({ qid: "q2", imageId: image.imageId, uid: OWNER }),
    ).rejects.toMatchObject({ status: 404 });
    storage.files.clear();
    await expect(
      get.execute({ qid: "q1", imageId: image.imageId, uid: OWNER }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("DeleteQuizImageUseCase", () => {
  it("作成者は DB の行とファイルを削除できる", async () => {
    const { add, remove, images, storage } = await setup();
    const image = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });

    await remove.execute({ qid: "q1", imageId: image.imageId, uid: OWNER });

    expect(images.DB).toHaveLength(0);
    expect(storage.files.size).toBe(0);
  });

  it("他人の削除と存在しない画像は 404 にして、画像を残す", async () => {
    const { add, remove, images } = await setup();
    const image = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });

    await expect(
      remove.execute({
        qid: "q1",
        imageId: image.imageId,
        uid: "someone-else",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      remove.execute({ qid: "q1", imageId: "missing", uid: OWNER }),
    ).rejects.toMatchObject({ status: 404 });
    expect(images.DB).toHaveLength(1);
  });

  it("ファイルの削除に失敗しても、DB から消えていれば成功として扱う", async () => {
    const { add, remove, images, storage } = await setup();
    const image = await add.execute({
      qid: "q1",
      uid: OWNER,
      role: "answer",
      bytes: png(),
    });
    vi.spyOn(storage, "delete").mockRejectedValue(new Error("disk error"));

    await expect(
      remove.execute({ qid: "q1", imageId: image.imageId, uid: OWNER }),
    ).resolves.toBeUndefined();
    expect(images.DB).toHaveLength(0);
  });
});

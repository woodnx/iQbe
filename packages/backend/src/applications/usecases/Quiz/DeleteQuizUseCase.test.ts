import Quiz from "@/domains/Quiz/index.js";
import QuizImage from "@/domains/QuizImage/index.js";
import { InMemoryQuizAttachedTagsInfra } from "@/interfaces/infra/InMemory/QuizAttachedTagsInfra.js";
import { InMemoryQuizImageInfra } from "@/interfaces/infra/InMemory/QuizImageInfra.js";
import { InMemoryQuizImageStorage } from "@/interfaces/infra/InMemory/QuizImageStorage.js";
import { InMemoryQuizInfra } from "@/interfaces/infra/InMemory/QuizInfra.js";
import { InMemoryTagInfra } from "@/interfaces/infra/InMemory/TagInfra.js";
import { MockTransactionManager } from "../../shared/MockTransactionManager.js";
import { AddQuizUseCase, AddQuizUseCaseCommand } from "./AddQuizUseCase.js";
import { DeleteQuizUseCase } from "./DeleteQuizUseCase.js";

describe("DeleteQuizUseCase", () => {
  it("クイズが正常に削除できる", async () => {
    const quizRepository = new InMemoryQuizInfra();
    const tagRepository = new InMemoryTagInfra();
    const quizAttachedTagsRepository = new InMemoryQuizAttachedTagsInfra();
    const mockTransactionManager = new MockTransactionManager();
    const addQuizUseCase = new AddQuizUseCase(
      mockTransactionManager,
      quizRepository,
      tagRepository,
      quizAttachedTagsRepository,
    );
    const deleteQuizUseCase = new DeleteQuizUseCase(
      mockTransactionManager,
      quizRepository,
      tagRepository,
      quizAttachedTagsRepository,
      new InMemoryQuizImageInfra(),
      new InMemoryQuizImageStorage(),
    );

    // 事前にクイズを追加
    const command: Required<AddQuizUseCaseCommand> = {
      question:
        "Google Chrome、Mozilla Firefox、Internet Explorerなど、インターネット上の情報を閲覧するためのソフトのことを英語で何というでしょう？",
      answer: "ブラウザ",
      tagLabels: ["tag1"],
      uid: "test-user",
      anotherAnswer: "ウェブブラウザ",
      categoryId: 1,
      wid: "test-wid",
    };
    const createdQuiz = await addQuizUseCase.execute(command);

    await expect(
      deleteQuizUseCase.execute({ qid: createdQuiz.qid, uid: "another-user" }),
    ).rejects.toMatchObject({ status: 403 });
    expect(await quizRepository.findByQid(createdQuiz.qid)).not.toBeNull();
    await expect(
      deleteQuizUseCase.execute({ qid: "missing", uid: command.uid }),
    ).rejects.toMatchObject({ status: 404 });

    // クイズの削除実行
    await deleteQuizUseCase.execute({
      qid: createdQuiz.qid,
      uid: command.uid,
    });

    // 削除後のクイズの検証
    const deletedQuiz = await quizRepository.findByQid(createdQuiz.qid);
    expect(deletedQuiz).toBeNull();

    const deletedTag1 = await tagRepository.findByLabel("tag1");
    expect(deletedTag1).toBeNull();
  });

  describe("画像のファイル", () => {
    const setup = async () => {
      const quizRepository = new InMemoryQuizInfra();
      const quizImageRepository = new InMemoryQuizImageInfra();
      const quizImageStorage = new InMemoryQuizImageStorage();
      const deleteQuizUseCase = new DeleteQuizUseCase(
        new MockTransactionManager(),
        quizRepository,
        new InMemoryTagInfra(),
        new InMemoryQuizAttachedTagsInfra(),
        quizImageRepository,
        quizImageStorage,
      );
      for (const qid of ["deleted", "kept"]) {
        await quizRepository.save(Quiz.create(qid, "問題", "答え", "owner"));
        for (const position of [0, 1]) {
          const image = QuizImage.create(qid, "answer", position, "image/png");
          await quizImageRepository.save(image);
          await quizImageStorage.save(image.fileName, new Uint8Array([1]));
        }
      }
      const filesOf = async (qid: string) =>
        (await quizImageRepository.findByQid(qid, "answer")).map(
          (image) => image.fileName,
        );
      return { deleteQuizUseCase, quizRepository, quizImageStorage, filesOf };
    };

    it("削除したクイズの画像ファイルだけを消す", async () => {
      const { deleteQuizUseCase, quizImageStorage, filesOf } = await setup();
      const kept = await filesOf("kept");

      await deleteQuizUseCase.execute({ qid: "deleted", uid: "owner" });

      expect([...quizImageStorage.files.keys()]).toEqual(kept);
    });

    it("クイズの削除が失敗したら、ファイルは消さない", async () => {
      const { deleteQuizUseCase, quizRepository, quizImageStorage } =
        await setup();
      vi.spyOn(quizRepository, "delete").mockRejectedValue(
        new Error("db down"),
      );

      await expect(
        deleteQuizUseCase.execute({ qid: "deleted", uid: "owner" }),
      ).rejects.toThrow("db down");
      expect(quizImageStorage.files.size).toBe(4);
    });

    it("ファイルの削除に失敗しても、クイズの削除は成功として扱う", async () => {
      const { deleteQuizUseCase, quizRepository, quizImageStorage } =
        await setup();
      vi.spyOn(quizImageStorage, "delete").mockRejectedValue(
        new Error("disk error"),
      );

      await expect(
        deleteQuizUseCase.execute({ qid: "deleted", uid: "owner" }),
      ).resolves.toBeUndefined();
      expect(await quizRepository.findByQid("deleted")).toBeNull();
    });
  });
});

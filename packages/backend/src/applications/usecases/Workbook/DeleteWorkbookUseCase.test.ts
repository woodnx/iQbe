import QuizImage from "@/domains/QuizImage/index.js";
import Workbook from "@/domains/Workbook/index.js";
import { InMemoryQuizAttachedTagsInfra } from "@/interfaces/infra/InMemory/QuizAttachedTagsInfra.js";
import { InMemoryQuizImageInfra } from "@/interfaces/infra/InMemory/QuizImageInfra.js";
import { InMemoryQuizImageStorage } from "@/interfaces/infra/InMemory/QuizImageStorage.js";
import { InMemoryQuizInfra } from "@/interfaces/infra/InMemory/QuizInfra.js";
import { InMemoryTagInfra } from "@/interfaces/infra/InMemory/TagInfra.js";
import { InMemoryWorkbookInfra } from "@/interfaces/infra/InMemory/WorkbookInfra.js";
import { MockTransactionManager } from "../../shared/MockTransactionManager.js";
import { AddQuizUseCase } from "../Quiz/AddQuizUseCase.js";
import { DeleteWorkbookUseCase } from "./DeleteWorkbookUseCase.js";

const createWorkbook = (wid: string, name: string, creatorUid: string) =>
  new Workbook(wid, name, null, creatorUid, null, null, 0, 0, 0, 0, null);

const setup = () => {
  const transactionManager = new MockTransactionManager();
  const workbookRepository = new InMemoryWorkbookInfra();
  const quizRepository = new InMemoryQuizInfra();
  const tagRepository = new InMemoryTagInfra();
  const quizAttachedTagsRepository = new InMemoryQuizAttachedTagsInfra();
  const quizImageRepository = new InMemoryQuizImageInfra();
  const quizImageStorage = new InMemoryQuizImageStorage();
  const deleteWorkbookUseCase = new DeleteWorkbookUseCase(
    transactionManager,
    workbookRepository,
    quizRepository,
    tagRepository,
    quizAttachedTagsRepository,
    quizImageRepository,
    quizImageStorage,
  );
  const addQuizUseCase = new AddQuizUseCase(
    transactionManager,
    quizRepository,
    tagRepository,
    quizAttachedTagsRepository,
  );
  const addQuiz = (wid: string, uid: string, tagLabels: string[] = []) =>
    addQuizUseCase.execute({
      question: `${wid} の問題`,
      answer: "答え",
      uid,
      wid,
      tagLabels,
    });
  /** クイズに答えの画像を 1 枚付け、そのファイル名を返す。 */
  const attachImage = async (qid: string) => {
    const image = QuizImage.create(qid, "answer", 0, "image/png");
    await quizImageRepository.save(image);
    await quizImageStorage.save(image.fileName, new Uint8Array([1]));
    return image.fileName;
  };

  return {
    deleteWorkbookUseCase,
    quizImageStorage,
    attachImage,
    workbookRepository,
    quizRepository,
    tagRepository,
    addQuiz,
  };
};

describe("DeleteWorkbookUseCase", () => {
  it("他人の問題集は削除できず、そのクイズも残る", async () => {
    const {
      deleteWorkbookUseCase,
      workbookRepository,
      quizRepository,
      quizImageStorage,
      addQuiz,
      attachImage,
    } = setup();
    await workbookRepository.save(createWorkbook("private", "Owned", "owner"));
    const quiz = await addQuiz("private", "owner");
    const imageFile = await attachImage(quiz.qid);

    await expect(
      deleteWorkbookUseCase.execute({ uid: "other", wid: "private" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(
      await workbookRepository.findByWid("private", "owner"),
    ).not.toBeNull();
    expect(await quizRepository.findByQid(quiz.qid)).not.toBeNull();
    expect(quizImageStorage.files.has(imageFile)).toBe(true);
  });

  it("問題集を削除して一覧を返せる", async () => {
    const { deleteWorkbookUseCase, workbookRepository } = setup();
    await workbookRepository.save(createWorkbook("w1", "First", "user-a"));
    await workbookRepository.save(createWorkbook("w2", "Second", "user-a"));

    const result = await deleteWorkbookUseCase.execute({
      uid: "user-a",
      wid: "w1",
    });

    expect(await workbookRepository.findByWid("w1", "user-a")).toBeNull();
    expect(result).toEqual([
      {
        wid: "w2",
        name: "Second",
        date: undefined,
        creatorId: "user-a",
        levelId: null,
        color: null,
        total: 0,
        corrects: 0,
        wrongs: 0,
        ignored: 0,
        lastPracticedAt: null,
      },
    ]);
  });

  it("問題集のクイズとタグの付与も消え、他の問題集のクイズは残る", async () => {
    const {
      deleteWorkbookUseCase,
      workbookRepository,
      quizRepository,
      tagRepository,
      addQuiz,
    } = setup();
    await workbookRepository.save(createWorkbook("w1", "First", "user-a"));
    await workbookRepository.save(createWorkbook("w2", "Second", "user-a"));
    const deletedQuiz1 = await addQuiz("w1", "user-a", ["only-w1", "shared"]);
    const deletedQuiz2 = await addQuiz("w1", "user-a", ["only-w1"]);
    const keptQuiz = await addQuiz("w2", "user-a", ["shared"]);

    await deleteWorkbookUseCase.execute({ uid: "user-a", wid: "w1" });

    expect(await quizRepository.findByQid(deletedQuiz1.qid)).toBeNull();
    expect(await quizRepository.findByQid(deletedQuiz2.qid)).toBeNull();
    expect(await quizRepository.findByQid(keptQuiz.qid)).not.toBeNull();
    // 削除したクイズでしか使っていないタグは消え、他でも使うタグは使用数が減って残る
    expect(await tagRepository.findByLabel("only-w1")).toBeNull();
    expect((await tagRepository.findByLabel("shared"))?.usageCount).toBe(1);
  });

  it("問題集のクイズの画像ファイルも消え、他の問題集の画像は残る", async () => {
    const {
      deleteWorkbookUseCase,
      workbookRepository,
      quizImageStorage,
      addQuiz,
      attachImage,
    } = setup();
    await workbookRepository.save(createWorkbook("w1", "First", "user-a"));
    await workbookRepository.save(createWorkbook("w2", "Second", "user-a"));
    await attachImage((await addQuiz("w1", "user-a")).qid);
    await attachImage((await addQuiz("w1", "user-a")).qid);
    const keptFile = await attachImage((await addQuiz("w2", "user-a")).qid);

    await deleteWorkbookUseCase.execute({ uid: "user-a", wid: "w1" });

    expect([...quizImageStorage.files.keys()]).toEqual([keptFile]);
  });
});

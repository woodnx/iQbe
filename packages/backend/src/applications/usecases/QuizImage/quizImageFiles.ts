import { QUIZ_IMAGE_ROLES } from "@/domains/QuizImage/index.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";

/*
 * クイズを削除すると quiz_images の行は外部キーで消えるが、ファイルは残る。
 * そのため、クイズを消すユースケース（クイズの削除・問題集の削除）は次の順で処理する。
 *
 * 1. トランザクションの中で、クイズを消す前に collectQuizImageFiles でファイル名を集める
 * 2. トランザクションがコミットされた後で、deleteQuizImageFiles でファイルを消す
 *
 * コミット前に消すと、ロールバックしたときに DB の行だけが残り、画像を表示できなくなる。
 */

/**
 * 削除するクイズの画像のファイル名。トランザクションの中で、クイズを消す前に呼ぶ。
 * クイズの行をロックするので、集めた後に画像が追加されてファイルだけが残ることはない。
 */
export async function collectQuizImageFiles(
  quizImageRepository: IQuizImageRepository,
  qid: string,
): Promise<string[]> {
  await quizImageRepository.lockQuiz(qid);
  const fileNames: string[] = [];
  for (const role of QUIZ_IMAGE_ROLES)
    for (const image of await quizImageRepository.findByQid(qid, role))
      fileNames.push(image.fileName);
  return fileNames;
}

/**
 * コミットの後でファイルを消す。DB からは既に消えているので、失敗しても
 * 使われないファイルが残るだけとして、クイズの削除自体は成功として扱う。
 */
export async function deleteQuizImageFiles(
  quizImageStorage: IQuizImageStorage,
  fileNames: string[],
): Promise<void> {
  await Promise.allSettled(
    fileNames.map((fileName) => quizImageStorage.delete(fileName)),
  );
}

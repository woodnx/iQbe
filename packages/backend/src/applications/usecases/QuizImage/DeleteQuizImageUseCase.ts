import type IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";
import { ApiError } from "@/http/ApiError.js";
import { findOwnQuiz } from "./findOwnQuiz.js";

export type DeleteQuizImageUseCaseCommand = {
  qid: string;
  imageId: string;
  uid: string;
};

/** 自分のクイズから画像を 1 枚削除する。残りの画像の表示順は詰めない。 */
export class DeleteQuizImageUseCase {
  constructor(
    private quizRepository: IQuizRepository,
    private quizImageRepository: IQuizImageRepository,
    private quizImageStorage: IQuizImageStorage,
  ) {}

  async execute(command: DeleteQuizImageUseCaseCommand): Promise<void> {
    await findOwnQuiz(this.quizRepository, command.qid, command.uid);
    const image = await this.quizImageRepository.findByImageId(
      command.qid,
      command.imageId,
    );
    if (!image) throw new ApiError().notFound("Quiz image not found.");

    // 先に DB から消す。ファイルの削除に失敗しても、使われないファイルが残るだけで
    // 「DB にはあるのにファイルが無い」状態にはならないため、削除自体は成功として扱う。
    await this.quizImageRepository.delete(image);
    await this.quizImageStorage.delete(image.fileName).catch(() => {});
  }
}

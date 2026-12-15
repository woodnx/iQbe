import type IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import type { QuizImageMimeType } from "@/domains/QuizImage/imageType.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";
import { ApiError } from "@/http/ApiError.js";
import { findOwnQuiz } from "./findOwnQuiz.js";

export type GetQuizImageUseCaseCommand = {
  qid: string;
  imageId: string;
  uid: string;
};

/** 自分のクイズの画像を返す。他人の画像は存在しないものとして扱う。 */
export class GetQuizImageUseCase {
  constructor(
    private quizRepository: IQuizRepository,
    private quizImageRepository: IQuizImageRepository,
    private quizImageStorage: IQuizImageStorage,
  ) {}

  async execute(
    command: GetQuizImageUseCaseCommand,
  ): Promise<{ bytes: Uint8Array; mimeType: QuizImageMimeType }> {
    await findOwnQuiz(this.quizRepository, command.qid, command.uid);
    const image = await this.quizImageRepository.findByImageId(
      command.qid,
      command.imageId,
    );
    const bytes = image
      ? await this.quizImageStorage.read(image.fileName)
      : null;
    if (!image || !bytes)
      throw new ApiError().notFound("Quiz image not found.");
    return { bytes, mimeType: image.mimeType };
  }
}

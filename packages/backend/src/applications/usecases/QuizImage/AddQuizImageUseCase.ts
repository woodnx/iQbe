import type ITransactionManager from "@/applications/shared/ITransactionManager.js";
import type IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import { detectQuizImageType } from "@/domains/QuizImage/imageType.js";
import QuizImage, {
  MAX_QUIZ_IMAGE_BYTES,
  MAX_QUIZ_IMAGES_PER_ROLE,
  type QuizImageRole,
} from "@/domains/QuizImage/index.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";
import { ApiError } from "@/http/ApiError.js";
import { findOwnQuiz } from "./findOwnQuiz.js";

export type AddQuizImageUseCaseCommand = {
  qid: string;
  uid: string;
  role: QuizImageRole;
  bytes: Uint8Array;
};

/** 自分のクイズの末尾に画像を 1 枚追加する。 */
export class AddQuizImageUseCase {
  constructor(
    private transactionManager: ITransactionManager,
    private quizRepository: IQuizRepository,
    private quizImageRepository: IQuizImageRepository,
    private quizImageStorage: IQuizImageStorage,
  ) {}

  async execute(command: AddQuizImageUseCaseCommand): Promise<QuizImage> {
    await findOwnQuiz(this.quizRepository, command.qid, command.uid);

    if (command.bytes.byteLength > MAX_QUIZ_IMAGE_BYTES)
      throw new ApiError().invalidParams(
        `The image must be ${MAX_QUIZ_IMAGE_BYTES} bytes or smaller.`,
      );
    const mimeType = detectQuizImageType(command.bytes);
    if (!mimeType)
      throw new ApiError().invalidParams(
        "The image must be PNG, JPEG, GIF or WebP.",
      );

    // ファイルを書いてから DB に登録する。登録に失敗したら書いたファイルを消し、
    // 「DB にはあるのにファイルが無い」状態を作らない。
    let created: QuizImage | undefined;
    try {
      return await this.transactionManager.begin(async () => {
        // 確認の後にクイズが削除されていたら、存在しないクイズと同じく 404 にする。
        if (!(await this.quizImageRepository.lockQuiz(command.qid)))
          throw new ApiError().notFound("Quiz not found.");
        const images = await this.quizImageRepository.findByQid(
          command.qid,
          command.role,
        );
        if (images.length >= MAX_QUIZ_IMAGES_PER_ROLE)
          throw new ApiError().invalidParams(
            `A quiz can have up to ${MAX_QUIZ_IMAGES_PER_ROLE} images.`,
          );
        const position =
          Math.max(-1, ...images.map((image) => image.position)) + 1;
        const image = QuizImage.create(
          command.qid,
          command.role,
          position,
          mimeType,
        );
        created = image;
        await this.quizImageStorage.save(image.fileName, command.bytes);
        await this.quizImageRepository.save(image);
        return image;
      });
    } catch (error) {
      if (created)
        await this.quizImageStorage.delete(created.fileName).catch(() => {});
      throw error;
    }
  }
}

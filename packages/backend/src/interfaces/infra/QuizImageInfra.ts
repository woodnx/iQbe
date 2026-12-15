import type { QuizImageMimeType } from "@/domains/QuizImage/imageType.js";
import QuizImage, { type QuizImageRole } from "@/domains/QuizImage/index.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import KyselyClientManager from "./kysely/KyselyClientManager.js";

export default class QuizImageInfra implements IQuizImageRepository {
  constructor(private clientManager: KyselyClientManager) {}

  private selectImages() {
    return this.clientManager
      .getClient()
      .selectFrom("quiz_images")
      .innerJoin("quizzes", "quizzes.id", "quiz_images.quiz_id")
      .select([
        "quiz_images.image_id",
        "quizzes.qid",
        "quiz_images.role",
        "quiz_images.position",
        "quiz_images.file_name",
        "quiz_images.mime_type",
      ]);
  }

  private static toEntity(row: {
    image_id: string;
    qid: string;
    role: string;
    position: number;
    file_name: string;
    mime_type: string;
  }): QuizImage {
    // 値は AddQuizImageUseCase が検証してから保存したものだけ。
    return QuizImage.reconstruct(
      row.image_id,
      row.qid,
      row.role as QuizImageRole,
      row.position,
      row.file_name,
      row.mime_type as QuizImageMimeType,
    );
  }

  async findByQid(qid: string, role: QuizImageRole): Promise<QuizImage[]> {
    const rows = await this.selectImages()
      .where("quizzes.qid", "=", qid)
      .where("quiz_images.role", "=", role)
      .orderBy("quiz_images.position")
      .orderBy("quiz_images.id")
      .execute();
    return rows.map(QuizImageInfra.toEntity);
  }

  async findByImageId(qid: string, imageId: string): Promise<QuizImage | null> {
    const row = await this.selectImages()
      .where("quizzes.qid", "=", qid)
      .where("quiz_images.image_id", "=", imageId)
      .executeTakeFirst();
    return row ? QuizImageInfra.toEntity(row) : null;
  }

  async lockQuiz(qid: string): Promise<boolean> {
    if (!this.clientManager.getActiveTransaction())
      throw new Error("Locking a quiz for its images requires a transaction");
    const quiz = await this.clientManager
      .getClient()
      .selectFrom("quizzes")
      .select("id")
      .where("qid", "=", qid)
      .forUpdate()
      .executeTakeFirst();
    return quiz !== undefined;
  }

  async save(image: QuizImage): Promise<void> {
    const client = this.clientManager.getClient();
    const { id: quizId } = await client
      .selectFrom("quizzes")
      .select("id")
      .where("qid", "=", image.qid)
      .executeTakeFirstOrThrow();
    await client
      .insertInto("quiz_images")
      .values({
        image_id: image.imageId,
        quiz_id: quizId,
        role: image.role,
        position: image.position,
        file_name: image.fileName,
        mime_type: image.mimeType,
        created: new Date(),
      })
      .execute();
  }

  async delete(image: QuizImage): Promise<void> {
    await this.clientManager
      .getClient()
      .deleteFrom("quiz_images")
      .where("image_id", "=", image.imageId)
      .execute();
  }
}

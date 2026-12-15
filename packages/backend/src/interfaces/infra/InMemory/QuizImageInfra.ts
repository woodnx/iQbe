import QuizImage, { type QuizImageRole } from "@/domains/QuizImage/index.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";

export class InMemoryQuizImageInfra implements IQuizImageRepository {
  public DB: QuizImage[] = [];

  async findByQid(qid: string, role: QuizImageRole): Promise<QuizImage[]> {
    return this.DB.filter(
      (image) => image.qid === qid && image.role === role,
    ).sort((a, b) => a.position - b.position);
  }

  async findByImageId(qid: string, imageId: string): Promise<QuizImage | null> {
    return (
      this.DB.find((image) => image.qid === qid && image.imageId === imageId) ??
      null
    );
  }

  async lockQuiz(): Promise<boolean> {
    return true;
  }

  async save(image: QuizImage): Promise<void> {
    this.DB.push(image);
  }

  async delete(image: QuizImage): Promise<void> {
    this.DB = this.DB.filter((saved) => saved.imageId !== image.imageId);
  }
}

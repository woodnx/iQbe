import IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import { IQuizAttachedTagsRepository } from "@/domains/QuizAttachedTags/IQuizAttachedTagsRepository.js";
import { QuizAttachedTags } from "@/domains/QuizAttachedTags/index.js";
import { QuizAttachedTagsService } from "@/domains/QuizAttachedTags/QuizAttachedTagsService.js";
import type IQuizImageRepository from "@/domains/QuizImage/IQuizImageRepository.js";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";
import ITagRepository from "@/domains/Tag/ITagRepository.js";
import { ApiError } from "@/http/ApiError.js";
import ITransactionManager from "../../shared/ITransactionManager.js";
import {
  collectQuizImageFiles,
  deleteQuizImageFiles,
} from "../QuizImage/quizImageFiles.js";

export type DeleteQuizUseCaseCommand = {
  qid: string;
  uid: string;
};

export class DeleteQuizUseCase {
  constructor(
    private transactionManager: ITransactionManager,
    private quizRepository: IQuizRepository,
    private tagRepository: ITagRepository,
    private quizAttachedTagsRepository: IQuizAttachedTagsRepository,
    private quizImageRepository: IQuizImageRepository,
    private quizImageStorage: IQuizImageStorage,
  ) {}

  async execute(command: DeleteQuizUseCaseCommand): Promise<void> {
    const quizAttachedTagsService = new QuizAttachedTagsService(
      this.quizAttachedTagsRepository,
      this.tagRepository,
    );
    const quiz = await this.quizRepository.findByQid(command.qid);

    if (!quiz)
      throw new ApiError({
        title: "NO_QUIZ",
        detail: "This qid is not available id",
        status: 404,
        type: "about:blank",
      });

    if (!quiz.isEditable(command.uid)) throw new ApiError().accessDenied();

    const assignedTags = QuizAttachedTags.create(quiz.qid, []);

    const imageFiles = await this.transactionManager.begin(async () => {
      const files = await collectQuizImageFiles(
        this.quizImageRepository,
        quiz.qid,
      );
      await quizAttachedTagsService.updateAttachedTags(assignedTags);
      await this.quizRepository.delete(quiz);
      return files;
    });
    await deleteQuizImageFiles(this.quizImageStorage, imageFiles);
  }
}

import IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import { IQuizAttachedTagsRepository } from "@/domains/QuizAttachedTags/IQuizAttachedTagsRepository.js";
import { QuizAttachedTags } from "@/domains/QuizAttachedTags/index.js";
import { QuizAttachedTagsService } from "@/domains/QuizAttachedTags/QuizAttachedTagsService.js";
import ITagRepository from "@/domains/Tag/ITagRepository.js";
import IWorkbookRepository from "@/domains/Workbook/IWorkbookRepository.js";
import { ApiError } from "@/http/ApiError.js";
import ITransactionManager from "../../shared/ITransactionManager.js";

import { toWorkbooksDTO, WorkbooksDTO } from "./WorkbookMapper.js";

export type DeleteWorkbookUseCaseCommand = {
  uid: string;
  wid: string;
};

export class DeleteWorkbookUseCase {
  constructor(
    private transactionManager: ITransactionManager,
    private workbookRepository: IWorkbookRepository,
    private quizRepository: IQuizRepository,
    private tagRepository: ITagRepository,
    private quizAttachedTagsRepository: IQuizAttachedTagsRepository,
  ) {}

  async execute(command: DeleteWorkbookUseCaseCommand): Promise<WorkbooksDTO> {
    const quizAttachedTagsService = new QuizAttachedTagsService(
      this.quizAttachedTagsRepository,
      this.tagRepository,
    );

    await this.transactionManager.begin(async () => {
      // クイズを消す前に持ち主を確かめる。他人の問題集のクイズは消さない
      const workbook = await this.workbookRepository.findByWid(
        command.wid,
        command.uid,
      );
      if (!workbook) throw new ApiError().notFound();

      // tagging は quizzes への外部キーが RESTRICT で、タグの使用数も
      // QuizAttachedTagsService が管理している。そのため DeleteQuizUseCase と
      // 同じく、タグを外してからクイズを消す。
      // 解答履歴などは DB の ON DELETE CASCADE で一緒に消える
      const quizzes = await this.quizRepository.findManyByWid(command.wid);
      for (const quiz of quizzes) {
        await quizAttachedTagsService.updateAttachedTags(
          QuizAttachedTags.create(quiz.qid, []),
        );
        await this.quizRepository.delete(quiz);
      }

      if (!(await this.workbookRepository.delete(command.wid, command.uid)))
        throw new ApiError().notFound();
    });

    const workbooks = await this.workbookRepository.findManyByUid(command.uid);

    return toWorkbooksDTO(workbooks);
  }
}

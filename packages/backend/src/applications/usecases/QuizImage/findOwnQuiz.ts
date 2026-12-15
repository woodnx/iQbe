import type Quiz from "@/domains/Quiz/index.js";
import type IQuizRepository from "@/domains/Quiz/IQuizRepository.js";
import { ApiError } from "@/http/ApiError.js";

/**
 * 自分が作ったクイズを返す。クイズは作成者しか見られないため、他人のクイズも
 * 存在しないクイズと同じ 404 にして、存在すること自体を知らせない。
 */
export async function findOwnQuiz(
  quizRepository: IQuizRepository,
  qid: string,
  uid: string,
): Promise<Quiz> {
  const quiz = await quizRepository.findByQid(qid);
  if (!quiz || !quiz.isEditable(uid))
    throw new ApiError().notFound("Quiz not found.");
  return quiz;
}

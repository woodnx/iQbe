import type { Quiz } from "@/utils/api-types";
import { modals } from "@mantine/modals";

// ログイン中のユーザーが作ったクイズだけを編集できる
export const isOwnQuiz = (quiz: Pick<Quiz, "creatorId">) =>
  quiz.creatorId == localStorage.getItem("uid");

// 一覧と演習の両方から同じ値で編集モーダルを開くための共通処理
export const openQuizEditModal = (quiz: Quiz) =>
  modals.openContextModal({
    modal: "quizEdit",
    title: "クイズを編集",
    innerProps: {
      qid: quiz.qid,
      question: quiz.question,
      answer: quiz.answer,
      anotherAnswer: quiz.anotherAnswer || undefined,
      wid: quiz.workbook?.wid,
      tags: quiz.tags?.map((tag) => tag.label),
      category: quiz.category || undefined,
      answerImages: quiz.answerImages ?? [],
    },
    size: "xl",
    zIndex: 200,
  });

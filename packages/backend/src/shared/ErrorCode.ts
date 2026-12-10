/**
 * 業務エラーのコード。使う機能を実装するときに追加する。
 * HTTP ステータスはコードに固定せず、API ごとにコントローラーが respondError へ対応表を渡して決める。
 */
export const ErrorCode = {
  /** 解答した問題が無い。 */
  QUIZ_NOT_FOUND: "QUIZ_NOT_FOUND",
  /** 同じ clientAttemptId で、内容の違う解答がすでに保存されている。 */
  CLIENT_ATTEMPT_ID_CONFLICT: "CLIENT_ATTEMPT_ID_CONFLICT",
  /** 指定された復習セッションの項目が無いか、他人のもの。 */
  REVIEW_SESSION_ITEM_NOT_FOUND: "REVIEW_SESSION_ITEM_NOT_FOUND",
  /** 指定された復習セッションの項目と、解答した問題が食い違う。 */
  REVIEW_SESSION_ITEM_QUIZ_MISMATCH: "REVIEW_SESSION_ITEM_QUIZ_MISMATCH",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

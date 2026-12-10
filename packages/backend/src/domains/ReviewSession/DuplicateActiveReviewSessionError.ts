/** 同じユーザーの進行中の回が既にあった。作成処理は何も確定していない。 */
export default class DuplicateActiveReviewSessionError extends Error {
  constructor(cause?: unknown) {
    super("An active review session already exists", { cause });
    this.name = "DuplicateActiveReviewSessionError";
  }
}

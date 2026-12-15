import ReviewSession, { type NewReviewSessionItem } from "./index.js";
import type ReviewSessionItem from "./ReviewSessionItem.js";

export type NewReviewSession = Readonly<{
  uid: string;
  studyDate: string;
  dueBefore: Date;
  startedAt: Date;
  /** 出題順。position はこの順に 0 から振る。 */
  targets: ReadonlyArray<Readonly<{ qid: string; dueAt: Date }>>;
}>;

export default interface IReviewSessionRepository {
  /**
   * 進行中の回。項目が閲覧できるか（本人が作成した問題か）は読み取り時点で判定する。
   */
  findActiveByUid(uid: string): Promise<ReviewSession | null>;
  /** 本人の回だけを返す。完了済みの回も含む。作成直後の読み直しに使う。 */
  findById(uid: string, id: bigint): Promise<ReviewSession | null>;
  /**
   * studyDate（JST）に開始した本人の復習セッション（進行中・完了済みの両方）の、
   * 有効な項目（削除・閲覧不可を除く）の問題。重複は除く。今日の復習の集計に使う。
   */
  listQidsStartedOn(uid: string, studyDate: string): Promise<string[]>;
  /**
   * 回と項目を作り、回の id を返す。進行中の回が既にあれば
   * DuplicateActiveReviewSessionError を投げ、何も保存しない。
   */
  create(session: NewReviewSession): Promise<bigint>;
  /** 進行中の回を完了にする。完了済みなら何もしない。 */
  close(id: bigint, completedAt: Date): Promise<void>;
  /**
   * 項目を含む本人の復習セッションを排他ロックして返す（完了済みも含む）。トランザクション内でだけ呼べる。
   * 同じ復習セッションへの解答は、このロックを取った順に処理され、完了の判定を取りこぼさない。
   * ロックは問題の学習状態（UserQuizState）の後に取る。
   */
  findByItemIdForUpdate(
    uid: string,
    itemId: bigint,
  ): Promise<ReviewSession | null>;
  /** findActiveByUid の排他ロック版。トランザクション内でだけ呼べる。 */
  findActiveByUidForUpdate(uid: string): Promise<ReviewSession | null>;
  /**
   * ReviewSession.answer()・completeByOtherMode() が APPLIED を返した項目を保存する。
   * closedAt があれば復習セッションも閉じる。ロックした復習セッションに対して、同じトランザクションで呼ぶ。
   */
  saveAnswer(
    sessionId: bigint,
    item: ReviewSessionItem,
    closedAt: Date | null,
  ): Promise<void>;
  /**
   * ReviewSession.addRetryItem() が ADDED を返した項目を足す。ロックした復習セッションに対して、
   * 同じトランザクションで呼ぶ。ロックの中で決めた出題順なので、一意制約には掛からない。
   */
  addItem(sessionId: bigint, item: NewReviewSessionItem): Promise<void>;
}

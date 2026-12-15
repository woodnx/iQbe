import UserQuizState from ".";

export default interface IUserQuizStateRepository {
  findByUid(uid: string): Promise<UserQuizState[]>;
  findByUidAndQid(uid: string, qid: string): Promise<UserQuizState | null>;
  /**
   * 本人が作成した解答済みの問題のうち、復習期限が dueBefore より前のもの。期限の古い順で、
   * 同じ期限は問題の登録順。未学習（期限なし）は含めない。件数の上限は設けない。
   * 境界を呼び出し側が渡すのは、「当日中」（スマート復習）と「今まで」（今日の5問）を
   * 同じ抽出で扱うため。
   */
  listDueBefore(uid: string, dueBefore: Date): Promise<UserQuizState[]>;
  /**
   * 行が無ければ未学習の状態で作り、排他ロックして返す。トランザクション内でだけ呼べる。
   * 同じユーザー・問題への解答は、このロックを取った順に処理される。
   */
  findOrCreateForUpdate(uid: string, qid: string): Promise<UserQuizState>;
  /**
   * findOrCreateForUpdate でロックした行を、同じトランザクションの中で上書きする。
   * ロックや同時更新の確認はしないので、ロックせずに呼ぶと他の解答の更新を失い得る。
   * 行が無ければ例外を投げる。
   */
  save(userQuizState: UserQuizState): Promise<UserQuizState>;
}

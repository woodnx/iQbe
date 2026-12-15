/** 対象外になった理由。問題の削除と、開始後に閲覧できなくなった場合を区別して示す。 */
export type ReviewSessionItemExclusion = "DELETED" | "INACCESSIBLE";

const isValidTime = (time: Date | null) =>
  time === null || !Number.isNaN(time.getTime());

/**
 * 復習セッションの対象項目 1 件。対象の問題と、この復習セッションの中だけの進み具合を持つ。
 * 開始時に作るほか、演習で間違えた問題を ReviewSession.addRetryItem() で末尾に足す。
 * 進み具合は ReviewSession の answer()・completeByOtherMode() からだけ変える。
 * この型は書き換え用のメソッドを持たず、コンストラクターは保存された状態の組み立て直しに使う。
 */
export default class ReviewSessionItem {
  constructor(
    private _id: bigint,
    /** 問題が削除されると null。 */
    private _qid: string | null,
    private _position: number,
    /** 対象に加わった時点の復習期限（開始時、または演習で間違えて足したとき）。 */
    private _dueAt: Date,
    /** null は未解答。 */
    private _lastAnsweredAt: Date | null,
    /** 正解した時刻。一度埋めたら戻さない。 */
    private _completedAt: Date | null,
    /**
     * 問題の今の復習期限（user_quiz_states.next_review_at）。解き直しの時刻に使う。
     * _isAccessible と同じく読み取り時点の値で、この項目としては保存しない。
     */
    private _quizDueAt: Date | null = null,
    /** 読み取り時点で閲覧できるか。保存せず、取得のたびに判定する。 */
    private _isAccessible = true,
  ) {
    if (!Number.isInteger(_position) || _position < 0) {
      throw new RangeError("Review session item position must be >= 0");
    }
    if (
      ![_dueAt, _lastAnsweredAt, _completedAt, _quizDueAt].every(isValidTime)
    ) {
      throw new RangeError("Review session item times must be valid");
    }
    if (_lastAnsweredAt === null && _completedAt !== null) {
      throw new RangeError("Unanswered review session item has no progress");
    }
  }

  get id(): bigint {
    return this._id;
  }

  get qid(): string | null {
    return this._qid;
  }

  get position(): number {
    return this._position;
  }

  get dueAt(): Date {
    return this._dueAt;
  }

  get lastAnsweredAt(): Date | null {
    return this._lastAnsweredAt;
  }

  get completedAt(): Date | null {
    return this._completedAt;
  }

  get quizDueAt(): Date | null {
    return this._quizDueAt;
  }

  get isAccessible(): boolean {
    return this._isAccessible;
  }

  /**
   * この復習セッションでの再出題時刻。解答済みで未完了の項目だけが持ち、問題の今の復習期限を使う。
   * 期限を別に持たないので、別モードの解答で期限が変わればそれに従う。
   */
  get retryDueAt(): Date | null {
    if (this._lastAnsweredAt === null || this.isCompleted) return null;
    return this._quizDueAt;
  }

  get exclusion(): ReviewSessionItemExclusion | null {
    if (this._qid === null) return "DELETED";
    if (!this._isAccessible) return "INACCESSIBLE";
    return null;
  }

  get isCompleted(): boolean {
    return this._completedAt !== null;
  }
}

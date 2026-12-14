import LearningStepMinutes from "./LearningStepMinutes.js";
import PracticeQuizCount from "./PracticeQuizCount.js";
import ThinkingCountdownSeconds from "./ThinkingCountdownSeconds.js";

/** 保存・応答に使う、設定の素の値。 */
export type UserPreferenceValues = Readonly<{
  thinkingCountdownSeconds: number;
  practiceQuizCount: number;
  learningStepMinutes: number;
}>;

/** 1 利用者の個人設定。値の範囲は各 ValueObject が守る。値を変えるときは新しいインスタンスを返す。 */
export default class UserPreference {
  private constructor(
    private _uid: string,
    private _thinkingCountdownSeconds: ThinkingCountdownSeconds,
    private _practiceQuizCount: PracticeQuizCount,
    private _learningStepMinutes: LearningStepMinutes,
  ) {}

  /** まだ保存していない利用者の設定。 */
  static default(uid: string): UserPreference {
    return UserPreference.restore(uid, {
      thinkingCountdownSeconds: ThinkingCountdownSeconds.DEFAULT,
      practiceQuizCount: PracticeQuizCount.DEFAULT,
      learningStepMinutes: LearningStepMinutes.DEFAULT,
    });
  }

  /** 素の値から作る。範囲外の値は RangeError になる。 */
  static restore(uid: string, values: UserPreferenceValues): UserPreference {
    return new UserPreference(
      uid,
      new ThinkingCountdownSeconds(values.thinkingCountdownSeconds),
      new PracticeQuizCount(values.practiceQuizCount),
      new LearningStepMinutes(values.learningStepMinutes),
    );
  }

  /** 指定した項目だけを変える。指定しなかった項目は今の値のまま。 */
  change(changes: Partial<UserPreferenceValues>): UserPreference {
    const current = this.values;
    return UserPreference.restore(this._uid, {
      thinkingCountdownSeconds:
        changes.thinkingCountdownSeconds ?? current.thinkingCountdownSeconds,
      practiceQuizCount: changes.practiceQuizCount ?? current.practiceQuizCount,
      learningStepMinutes:
        changes.learningStepMinutes ?? current.learningStepMinutes,
    });
  }

  get uid(): string {
    return this._uid;
  }

  get values(): UserPreferenceValues {
    return {
      thinkingCountdownSeconds: this._thinkingCountdownSeconds.value,
      practiceQuizCount: this._practiceQuizCount.value,
      learningStepMinutes: this._learningStepMinutes.value,
    };
  }

  get thinkingCountdownSeconds(): ThinkingCountdownSeconds {
    return this._thinkingCountdownSeconds;
  }

  get practiceQuizCount(): PracticeQuizCount {
    return this._practiceQuizCount;
  }

  get learningStepMinutes(): LearningStepMinutes {
    return this._learningStepMinutes;
  }
}

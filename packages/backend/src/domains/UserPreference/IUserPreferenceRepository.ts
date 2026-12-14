import type UserPreference from "./index.js";

export default interface IUserPreferenceRepository {
  /** 保存した設定。まだ保存していない利用者は null（既定値はユースケースで補う）。 */
  findByUid(uid: string): Promise<UserPreference | null>;
  /** 行が無ければ作り、あればすべての項目を書き換える。 */
  save(preference: UserPreference): Promise<void>;
}

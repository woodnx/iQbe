import type IUserPreferenceRepository from "@/domains/UserPreference/IUserPreferenceRepository.js";
import type UserPreference from "@/domains/UserPreference/index.js";

export class InMemoryUserPreferenceInfra implements IUserPreferenceRepository {
  /** uid ごとの保存済みの設定。 */
  public DB = new Map<string, UserPreference>();

  async findByUid(uid: string): Promise<UserPreference | null> {
    return this.DB.get(uid) ?? null;
  }

  async save(preference: UserPreference): Promise<void> {
    this.DB.set(preference.uid, preference);
  }
}

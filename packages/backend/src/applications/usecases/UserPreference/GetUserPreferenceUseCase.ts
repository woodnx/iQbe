import type IUserPreferenceRepository from "@/domains/UserPreference/IUserPreferenceRepository.js";
import UserPreference from "@/domains/UserPreference/index.js";
import { Result } from "@/shared/Result.js";
import type { UserPreferenceDTO } from "@/types/dto.js";

export type GetUserPreferenceResult = Result<UserPreferenceDTO>;

export default class GetUserPreferenceUseCase {
  constructor(private userPreferenceRepository: IUserPreferenceRepository) {}

  /** 保存していない利用者には既定値を返す。読み取りだけで、行は作らない。 */
  async execute(uid: string): Promise<GetUserPreferenceResult> {
    const preference =
      (await this.userPreferenceRepository.findByUid(uid)) ??
      UserPreference.default(uid);
    return Result.success({ ...preference.values });
  }
}

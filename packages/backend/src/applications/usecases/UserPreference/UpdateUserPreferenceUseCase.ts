import type IUserPreferenceRepository from "@/domains/UserPreference/IUserPreferenceRepository.js";
import UserPreference, {
  type UserPreferenceValues,
} from "@/domains/UserPreference/index.js";
import { Result } from "@/shared/Result.js";
import type { UserPreferenceDTO } from "@/types/dto.js";

export type UpdateUserPreferenceResult = Result<UserPreferenceDTO>;

export default class UpdateUserPreferenceUseCase {
  constructor(private userPreferenceRepository: IUserPreferenceRepository) {}

  /**
   * 送られた項目だけを今の値に重ねて保存し、保存後の値を返す。
   * まだ保存していない利用者は既定値に重ねる。行には全項目を書くので、その後に既定値を変えても保存済みの値は変わらない。
   * 同じ利用者が別々の項目をほぼ同時に変えると、後から保存した側が先の変更を上書きし得る（同じ利用者の操作に限られるため許容する）。
   */
  async execute(
    uid: string,
    changes: Partial<UserPreferenceValues>,
  ): Promise<UpdateUserPreferenceResult> {
    const current =
      (await this.userPreferenceRepository.findByUid(uid)) ??
      UserPreference.default(uid);
    const changed = current.change(changes);
    await this.userPreferenceRepository.save(changed);
    return Result.success({ ...changed.values });
  }
}

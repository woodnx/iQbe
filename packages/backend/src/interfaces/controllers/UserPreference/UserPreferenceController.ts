import GetUserPreferenceUseCase from "@/applications/usecases/UserPreference/GetUserPreferenceUseCase.js";
import UpdateUserPreferenceUseCase from "@/applications/usecases/UserPreference/UpdateUserPreferenceUseCase.js";
import type { ApiContext } from "@/http/context.js";
import { respondError } from "../shared/respondError.js";
import { getPreferences, patchPreferences } from "./schema.js";

/** 業務エラーを定義していないユースケース用。 */
const NO_ERROR_STATUS = {};

export default class UserPreferenceController {
  constructor(
    private getUserPreferenceUseCase: GetUserPreferenceUseCase,
    private updateUserPreferenceUseCase: UpdateUserPreferenceUseCase,
  ) {}

  get() {
    return async (c: ApiContext<typeof getPreferences>) => {
      const result = await this.getUserPreferenceUseCase.execute(
        c.get("user").uid,
      );
      if (!result.ok) return respondError(c, result.error, NO_ERROR_STATUS);
      return c.json(result.data, 200);
    };
  }

  patch() {
    return async (c: ApiContext<typeof patchPreferences>) => {
      const result = await this.updateUserPreferenceUseCase.execute(
        c.get("user").uid,
        c.req.valid("json"),
      );
      if (!result.ok) return respondError(c, result.error, NO_ERROR_STATUS);
      return c.json(result.data, 200);
    };
  }
}

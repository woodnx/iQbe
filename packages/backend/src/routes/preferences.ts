import { Hono } from "hono";
import GetUserPreferenceUseCase from "@/applications/usecases/UserPreference/GetUserPreferenceUseCase.js";
import UpdateUserPreferenceUseCase from "@/applications/usecases/UserPreference/UpdateUserPreferenceUseCase.js";
import type { AppEnv } from "@/http/context.js";
import { validate } from "@/http/validate.js";
import { patchPreferences } from "@/interfaces/controllers/UserPreference/schema.js";
import UserPreferenceController from "@/interfaces/controllers/UserPreference/UserPreferenceController.js";
import KyselyClientManager from "@/interfaces/infra/kysely/KyselyClientManager.js";
import UserPreferenceInfra from "@/interfaces/infra/UserPreferenceInfra.js";

const userPreferenceInfra = new UserPreferenceInfra(new KyselyClientManager());
const userPreferenceController = new UserPreferenceController(
  new GetUserPreferenceUseCase(userPreferenceInfra),
  new UpdateUserPreferenceUseCase(userPreferenceInfra),
);

const router = new Hono<AppEnv>()
  .get("/", userPreferenceController.get())
  .patch(
    "/",
    validate("json", patchPreferences.json),
    userPreferenceController.patch(),
  );
export default router;

import type IUserPreferenceRepository from "@/domains/UserPreference/IUserPreferenceRepository.js";
import UserPreference from "@/domains/UserPreference/index.js";
import KyselyClientManager from "./kysely/KyselyClientManager.js";

export default class UserPreferenceInfra implements IUserPreferenceRepository {
  constructor(private clientManager: KyselyClientManager) {}

  async findByUid(uid: string): Promise<UserPreference | null> {
    const row = await this.clientManager
      .getClient()
      .selectFrom("user_preferences")
      .innerJoin("users", "users.id", "user_preferences.user_id")
      .select([
        "user_preferences.thinking_countdown_seconds",
        "user_preferences.practice_quiz_count",
        "user_preferences.learning_step_minutes",
      ])
      .where("users.uid", "=", uid)
      .executeTakeFirst();
    if (!row) return null;
    return UserPreference.restore(uid, {
      thinkingCountdownSeconds: row.thinking_countdown_seconds,
      practiceQuizCount: row.practice_quiz_count,
      learningStepMinutes: row.learning_step_minutes,
    });
  }

  async save(preference: UserPreference): Promise<void> {
    const client = this.clientManager.getClient();
    const { id: userId } = await client
      .selectFrom("users")
      .select("id")
      .where("uid", "=", preference.uid)
      .executeTakeFirstOrThrow();
    const now = new Date();
    const { thinkingCountdownSeconds, practiceQuizCount, learningStepMinutes } =
      preference.values;
    const values = {
      thinking_countdown_seconds: thinkingCountdownSeconds,
      practice_quiz_count: practiceQuizCount,
      learning_step_minutes: learningStepMinutes,
    };
    await client
      .insertInto("user_preferences")
      .values({ user_id: userId, ...values, created: now, modified: now })
      .onDuplicateKeyUpdate({ ...values, modified: now })
      .execute();
  }
}

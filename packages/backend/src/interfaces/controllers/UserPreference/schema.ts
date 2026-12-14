import { z } from "zod";
import LearningStepMinutes from "@/domains/UserPreference/LearningStepMinutes.js";
import PracticeQuizCount from "@/domains/UserPreference/PracticeQuizCount.js";
import ThinkingCountdownSeconds from "@/domains/UserPreference/ThinkingCountdownSeconds.js";

export const getPreferences = {};

export const patchPreferences = {
  // 知らない項目は書き間違いの可能性があるため、黙って捨てずに 400 にする。
  json: z
    .strictObject({
      thinkingCountdownSeconds: ThinkingCountdownSeconds.schema.optional(),
      practiceQuizCount: PracticeQuizCount.schema.optional(),
      learningStepMinutes: LearningStepMinutes.schema.optional(),
    })
    // 空の変更で行だけ作ると、その時点の既定値が保存されて後から既定値を変えても追従しなくなるため。
    .refine(
      (changes) => Object.values(changes).some((value) => value !== undefined),
      "At least one preference is required",
    ),
};

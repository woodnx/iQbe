import { z } from "zod";

export const postPractice = {
  json: z.object({
    qid: z.string(),
    judgement: z.number().int().min(0).max(2),
    pressedWord: z.number().int().min(-1),
    clientAttemptId: z.uuid(),
    /**
     * スマート復習の項目（GET /api/smart-reviews/current の session.items[].itemId）への解答なら指定する。
     * BIGINT を number で丸めないよう、10 進の文字列で受け取る。
     */
    reviewSessionItemId: z
      .string()
      .regex(/^[1-9][0-9]{0,19}$/)
      .optional(),
  }),
};

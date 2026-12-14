import PracticeUseCase, {
  type PracticeErrorCode,
} from "@/applications/usecases/PracticeUseCase.js";
import type { ApiContext } from "@/http/context.js";
import { respondError } from "../shared/respondError.js";
import { postPractice } from "./schema.js";

const ERROR_STATUS = {
  QUIZ_NOT_FOUND: 404,
  CLIENT_ATTEMPT_ID_CONFLICT: 409,
  REVIEW_SESSION_ITEM_NOT_FOUND: 404,
  REVIEW_SESSION_ITEM_QUIZ_MISMATCH: 409,
} as const satisfies Record<PracticeErrorCode, number>;

export default class PracticeController {
  constructor(private practiceUseCase: PracticeUseCase) {}

  practice() {
    return async (c: ApiContext<typeof postPractice>) => {
      const body = c.req.valid("json");
      const result = await this.practiceUseCase.addPractice(
        c.get("user").uid,
        body.qid,
        body.judgement,
        body.pressedWord,
        body.clientAttemptId,
        body.reviewSessionItemId === undefined
          ? null
          : BigInt(body.reviewSessionItemId),
      );
      if (!result.ok) return respondError(c, result.error, ERROR_STATUS);
      return c.json(result.data, 200);
    };
  }
}

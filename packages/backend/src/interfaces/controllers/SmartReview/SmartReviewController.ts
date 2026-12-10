import GetCurrentSmartReviewUseCase from "@/applications/usecases/SmartReview/GetCurrentSmartReviewUseCase.js";
import { StartSmartReviewUseCase } from "@/applications/usecases/SmartReview/StartSmartReviewUseCase.js";
import type { ApiContext } from "@/http/context.js";
import { respondError } from "../shared/respondError.js";
import { getSmartReviewsCurrent, postSmartReviews } from "./schema.js";

/** 業務エラーを定義していないユースケース用。 */
const NO_ERROR_STATUS = {};

export default class SmartReviewController {
  constructor(
    private startSmartReviewUseCase: StartSmartReviewUseCase,
    private getCurrentSmartReviewUseCase: GetCurrentSmartReviewUseCase,
  ) {}

  start() {
    return async (c: ApiContext<typeof postSmartReviews>) => {
      const result = await this.startSmartReviewUseCase.execute(
        c.get("user").uid,
      );
      if (!result.ok) return respondError(c, result.error, NO_ERROR_STATUS);
      return c.json(result.data, 200);
    };
  }

  current() {
    return async (c: ApiContext<typeof getSmartReviewsCurrent>) => {
      const result = await this.getCurrentSmartReviewUseCase.execute(
        c.get("user").uid,
      );
      if (!result.ok) return respondError(c, result.error, NO_ERROR_STATUS);
      return c.json(result.data, 200);
    };
  }
}

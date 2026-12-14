import { Hono } from "hono";
import GetCurrentSmartReviewUseCase from "@/applications/usecases/SmartReview/GetCurrentSmartReviewUseCase.js";
import { StartSmartReviewUseCase } from "@/applications/usecases/SmartReview/StartSmartReviewUseCase.js";
import type { AppEnv } from "@/http/context.js";
import SmartReviewController from "@/interfaces/controllers/SmartReview/SmartReviewController.js";
import KyselyClientManager from "@/interfaces/infra/kysely/KyselyClientManager.js";
import KyselyTransactionManager from "@/interfaces/infra/kysely/KyselyTransactionManager.js";
import ReviewSessionInfra from "@/interfaces/infra/ReviewSessionInfra.js";
import UserQuizStateInfra from "@/interfaces/infra/UserQuizStateInfra.js";

// トランザクションを共有するため、全リポジトリに同じ clientManager を渡す。
const kyselyClientManager = new KyselyClientManager();
const kyselyTransactionManager = new KyselyTransactionManager(
  kyselyClientManager,
);
const reviewSessionInfra = new ReviewSessionInfra(kyselyClientManager);
const userQuizStateInfra = new UserQuizStateInfra(kyselyClientManager);
const smartReviewController = new SmartReviewController(
  new StartSmartReviewUseCase(
    kyselyTransactionManager,
    reviewSessionInfra,
    userQuizStateInfra,
  ),
  new GetCurrentSmartReviewUseCase(reviewSessionInfra, userQuizStateInfra),
);

const router = new Hono<AppEnv>()
  .post("/", smartReviewController.start())
  .get("/current", smartReviewController.current());
export default router;

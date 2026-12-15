import { Hono } from "hono";
import { AddQuizUseCase } from "@/applications/usecases/Quiz/AddQuizUseCase.js";
import { AddQuizzesUseCase } from "@/applications/usecases/Quiz/AddQuizzesUseCase.js";
import { DeleteQuizUseCase } from "@/applications/usecases/Quiz/DeleteQuizUseCase.js";
import { EditQuizUseCase } from "@/applications/usecases/Quiz/EditQuizUseCase.js";
import { AddQuizImageUseCase } from "@/applications/usecases/QuizImage/AddQuizImageUseCase.js";
import { DeleteQuizImageUseCase } from "@/applications/usecases/QuizImage/DeleteQuizImageUseCase.js";
import { GetQuizImageUseCase } from "@/applications/usecases/QuizImage/GetQuizImageUseCase.js";
import type { AppEnv } from "@/http/context.js";
import { validate } from "@/http/validate.js";
import QuizController from "@/interfaces/controllers/Quiz/QuizController.js";
import {
  deleteQuizzesQid,
  getQuizzes,
  getQuizzesByIds,
  getQuizzesSize,
  postQuizzes,
  postQuizzesMultiple,
  putQuizzesQid,
} from "@/interfaces/controllers/Quiz/schema.js";
import QuizImageController from "@/interfaces/controllers/QuizImage/QuizImageController.js";
import {
  deleteQuizzesQidImagesImageId,
  getQuizzesQidImagesImageId,
  postQuizzesQidImages,
} from "@/interfaces/controllers/QuizImage/schema.js";
import CategoryInfra from "@/interfaces/infra/CategoryInfra.js";
import KyselyClientManager from "@/interfaces/infra/kysely/KyselyClientManager.js";
import KyselyTransactionManager from "@/interfaces/infra/kysely/KyselyTransactionManager.js";
import LocalQuizImageStorage, {
  quizImageDirectory,
} from "@/interfaces/infra/LocalQuizImageStorage.js";
import { QuizAssignedTagsInfra } from "@/interfaces/infra/QuizAssignedTags.js";
import QuizBulkInfra from "@/interfaces/infra/QuizBulkInfra.js";
import QuizImageInfra from "@/interfaces/infra/QuizImageInfra.js";
import QuizInfra from "@/interfaces/infra/QuizInfra.js";
import TagInfra from "@/interfaces/infra/TagInfra.js";

const kyselyClientManager = new KyselyClientManager();
const kyselyTransactionManager = new KyselyTransactionManager(
  kyselyClientManager,
);
const quizInfra = new QuizInfra(
  kyselyClientManager,
  new CategoryInfra(kyselyClientManager),
);
const tagInfra = new TagInfra(kyselyClientManager);
const quizAssignedTagsInfra = new QuizAssignedTagsInfra(kyselyClientManager);
const addQuizUseCase = new AddQuizUseCase(
  kyselyTransactionManager,
  quizInfra,
  tagInfra,
  quizAssignedTagsInfra,
);
const editQuizUseCase = new EditQuizUseCase(
  kyselyTransactionManager,
  quizInfra,
  tagInfra,
  quizAssignedTagsInfra,
);
const quizImageInfra = new QuizImageInfra(kyselyClientManager);
const quizImageStorage = new LocalQuizImageStorage(quizImageDirectory());
const deleteQuizUseCase = new DeleteQuizUseCase(
  kyselyTransactionManager,
  quizInfra,
  tagInfra,
  quizAssignedTagsInfra,
  quizImageInfra,
  quizImageStorage,
);
const quizController = new QuizController(
  quizInfra,
  addQuizUseCase,
  editQuizUseCase,
  deleteQuizUseCase,
  new AddQuizzesUseCase(
    kyselyTransactionManager,
    new QuizBulkInfra(kyselyClientManager),
  ),
);

const quizImageController = new QuizImageController(
  new AddQuizImageUseCase(
    kyselyTransactionManager,
    quizInfra,
    quizImageInfra,
    quizImageStorage,
  ),
  new GetQuizImageUseCase(quizInfra, quizImageInfra, quizImageStorage),
  new DeleteQuizImageUseCase(quizInfra, quizImageInfra, quizImageStorage),
);

const router = new Hono<AppEnv>()
  .get("/", validate("query", getQuizzes.query), quizController.get())
  .get(
    "/by-ids",
    validate("query", getQuizzesByIds.query),
    quizController.getByIds(),
  )
  .get("/size", validate("query", getQuizzesSize.query), quizController.size())
  .post("/", validate("json", postQuizzes.json), quizController.post())
  .post(
    "/multiple",
    validate("json", postQuizzesMultiple.json),
    quizController.multiplePost(),
  )
  .put(
    "/:qid",
    validate("param", putQuizzesQid.param),
    validate("json", putQuizzesQid.json),
    quizController.put(),
  )
  .delete(
    "/:qid",
    validate("param", deleteQuizzesQid.param),
    quizController.delete(),
  )
  .post(
    "/:qid/images",
    validate("param", postQuizzesQidImages.param),
    validate("form", postQuizzesQidImages.form),
    quizImageController.post(),
  )
  .get(
    "/:qid/images/:imageId",
    validate("param", getQuizzesQidImagesImageId.param),
    quizImageController.get(),
  )
  .delete(
    "/:qid/images/:imageId",
    validate("param", deleteQuizzesQidImagesImageId.param),
    quizImageController.delete(),
  );
export default router;

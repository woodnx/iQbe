import { Hono } from "hono";
import { CreateWorkbookUseCase } from "@/applications/usecases/Workbook/CreateWorkbookUseCase.js";
import { DeleteWorkbookUseCase } from "@/applications/usecases/Workbook/DeleteWorkbookUseCase.js";
import { GetAllWorkbooksUseCase } from "@/applications/usecases/Workbook/GetAllWorkbooksUseCase.js";
import { GetWorkbookUseCase } from "@/applications/usecases/Workbook/GetWorkbookUseCase.js";
import { UpdateWorkbookUseCase } from "@/applications/usecases/Workbook/UpdateWorkbookUseCase.js";
import WorkbookService from "@/domains/Workbook/WorkbookService.js";
import type { AppEnv } from "@/http/context.js";
import { validate } from "@/http/validate.js";
import {
  deleteWorkbooksWid,
  getWorkbooks,
  getWorkbooksAll,
  getWorkbooksWid,
  postWorkbooks,
  putWorkbooksWid,
} from "@/interfaces/controllers/Workbook/schema.js";
import WorkbookController from "@/interfaces/controllers/Workbook/WorkbookController.js";
import CategoryInfra from "@/interfaces/infra/CategoryInfra.js";
import KyselyClientManager from "@/interfaces/infra/kysely/KyselyClientManager.js";
import KyselyTransactionManager from "@/interfaces/infra/kysely/KyselyTransactionManager.js";
import LocalQuizImageStorage, {
  quizImageDirectory,
} from "@/interfaces/infra/LocalQuizImageStorage.js";
import { QuizAssignedTagsInfra } from "@/interfaces/infra/QuizAssignedTags.js";
import QuizImageInfra from "@/interfaces/infra/QuizImageInfra.js";
import QuizInfra from "@/interfaces/infra/QuizInfra.js";
import TagInfra from "@/interfaces/infra/TagInfra.js";
import WorkbookInfra from "@/interfaces/infra/WorkbookInfra.js";

const clientManager = new KyselyClientManager();
const workbookInfra = new WorkbookInfra(clientManager);
const workbookService = new WorkbookService();
const getWorkbooksUseCase = new GetAllWorkbooksUseCase(workbookInfra);
const getWorkbookUseCase = new GetWorkbookUseCase(workbookInfra);
const getAllWorkbooksUseCase = new GetAllWorkbooksUseCase(workbookInfra);
const createWorkbookUseCase = new CreateWorkbookUseCase(
  workbookInfra,
  workbookService,
);
const updateWorkbookUseCase = new UpdateWorkbookUseCase(workbookInfra);
// トランザクションは KyselyClientManager のインスタンスごとに管理されるため、
// 削除に関わるリポジトリはすべて同じ clientManager を共有する
const deleteWorkbookUseCase = new DeleteWorkbookUseCase(
  new KyselyTransactionManager(clientManager),
  workbookInfra,
  new QuizInfra(clientManager, new CategoryInfra(clientManager)),
  new TagInfra(clientManager),
  new QuizAssignedTagsInfra(clientManager),
  new QuizImageInfra(clientManager),
  new LocalQuizImageStorage(quizImageDirectory()),
);
const workbookController = new WorkbookController(
  getWorkbooksUseCase,
  getWorkbookUseCase,
  getAllWorkbooksUseCase,
  createWorkbookUseCase,
  updateWorkbookUseCase,
  deleteWorkbookUseCase,
);

const router = new Hono<AppEnv>()
  .get("/", workbookController.get())
  .get("/all", workbookController.getAll())
  .post("/", validate("json", postWorkbooks.json), workbookController.post())
  .get(
    "/:wid",
    validate("param", getWorkbooksWid.param),
    workbookController.getFromWid(),
  )
  .put(
    "/:wid",
    validate("param", putWorkbooksWid.param),
    validate("json", putWorkbooksWid.json),
    workbookController.put(),
  )
  .delete(
    "/:wid",
    validate("param", deleteWorkbooksWid.param),
    workbookController.delete(),
  );
export default router;

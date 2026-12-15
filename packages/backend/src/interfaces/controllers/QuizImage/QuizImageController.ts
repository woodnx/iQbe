import type { AddQuizImageUseCase } from "@/applications/usecases/QuizImage/AddQuizImageUseCase.js";
import type { DeleteQuizImageUseCase } from "@/applications/usecases/QuizImage/DeleteQuizImageUseCase.js";
import type { GetQuizImageUseCase } from "@/applications/usecases/QuizImage/GetQuizImageUseCase.js";
import type { ApiContext } from "@/http/context.js";
import type {
  deleteQuizzesQidImagesImageId,
  getQuizzesQidImagesImageId,
  postQuizzesQidImages,
} from "./schema.js";

export default class QuizImageController {
  constructor(
    private addQuizImageUseCase: AddQuizImageUseCase,
    private getQuizImageUseCase: GetQuizImageUseCase,
    private deleteQuizImageUseCase: DeleteQuizImageUseCase,
  ) {}

  post() {
    return async (c: ApiContext<typeof postQuizzesQidImages>) => {
      const { qid } = c.req.valid("param");
      const { role, file } = c.req.valid("form");
      const image = await this.addQuizImageUseCase.execute({
        qid,
        uid: c.get("user").uid,
        role,
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
      return c.json({ imageId: image.imageId }, 201);
    };
  }

  get() {
    return async (c: ApiContext<typeof getQuizzesQidImagesImageId>) => {
      const { qid, imageId } = c.req.valid("param");
      const { bytes, mimeType } = await this.getQuizImageUseCase.execute({
        qid,
        imageId,
        uid: c.get("user").uid,
      });
      return c.body(new Uint8Array(bytes), 200, {
        "Content-Type": mimeType,
        // 画像の中身は imageId ごとに変わらない。利用者ごとの内容なので共有キャッシュには置かせない。
        "Cache-Control": "private, max-age=86400",
        // 保存時に判定した形式以外として解釈させない。
        "X-Content-Type-Options": "nosniff",
      });
    };
  }

  delete() {
    return async (c: ApiContext<typeof deleteQuizzesQidImagesImageId>) => {
      const { qid, imageId } = c.req.valid("param");
      await this.deleteQuizImageUseCase.execute({
        qid,
        imageId,
        uid: c.get("user").uid,
      });
      return c.body(null, 204);
    };
  }
}

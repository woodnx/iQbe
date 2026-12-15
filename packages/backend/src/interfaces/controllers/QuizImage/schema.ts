import { z } from "zod";
import { QUIZ_IMAGE_ROLES } from "@/domains/QuizImage/index.js";

const qidParam = z.object({ qid: z.string().min(1).max(64) });
const imageParam = qidParam.extend({ imageId: z.uuid() });

export const postQuizzesQidImages = {
  param: qidParam,
  form: z.object({ role: z.enum(QUIZ_IMAGE_ROLES), file: z.instanceof(File) }),
};

export const getQuizzesQidImagesImageId = { param: imageParam };

export const deleteQuizzesQidImagesImageId = { param: imageParam };

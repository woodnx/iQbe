import type {
  Category as ApiCategory,
  Quiz as ApiQuiz,
  QuizInput as ApiQuizInput,
} from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";
import {
  QUIZZES_QUERY_KEY,
  QuerySnapshot,
  restoreQuerySnapshot,
  takeQuerySnapshot,
} from "@/utils/queryCache";
import { ContextModalProps } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType } from "hono/client";
import { useState } from "react";

import { fetchQuizzesByIds, replaceQuizInCaches } from "../quizCache";
import {
  QUIZ_IMAGE_THUMBNAIL_SIZE,
  quizImageQueryKey,
  updateAnswerImages,
  uploadAnswerImages,
} from "../quizImages";
import { QuizAnswerImagesEditor } from "./QuizAnswerImagesEditor";
import QuizEditForm from "./QuizEditForm";
import { QuizImage } from "./QuizImage";

type QuizEditSubmitValues = ApiQuizInput;
type Category = ApiCategory;
type Quiz = ApiQuiz;
type AnswerImage = NonNullable<Quiz["answerImages"]>[number];

interface Props {
  qid: string;
  question: string;
  answer: string;
  anotherAnswer?: string;
  wid?: string;
  category?: Category[];
  tags?: string[];
  answerImages?: AnswerImage[];
}

export default function QuizEditModal({
  context,
  id,
  innerProps,
}: ContextModalProps<Props>) {
  const { qid, answerImages: initialImages = [], ...formProps } = innerProps;
  const queryClient = useQueryClient();
  // 画像はフォームの保存を待たずに反映するので、モーダルの中で今の状態を持つ
  const [answerImages, setAnswerImages] = useState(initialImages);
  const [imageBusy, setImageBusy] = useState(false);

  // モーダルの表示と、一覧・演習のキャッシュの両方を書き換える
  const changeAnswerImages = (
    update: (images: AnswerImage[]) => AnswerImage[],
  ) => {
    setAnswerImages(update);
    queryClient.setQueriesData<Quiz[] | undefined>(
      { queryKey: QUIZZES_QUERY_KEY },
      (data) => updateAnswerImages(data, qid, update),
    );
  };
  const showImageError = (message: string) =>
    notifications.show({ title: message, message: "", color: "red" });

  const addImages = async (files: File[]) => {
    setImageBusy(true);
    try {
      await uploadAnswerImages(files, answerImages.length, {
        upload: (file) =>
          rpc.api.quizzes[":qid"].images
            .$post({ param: { qid }, form: { role: "answer", file } })
            .then(readResponse),
        onAdded: (image) => changeAnswerImages((images) => [...images, image]),
        onProblem: showImageError,
      });
    } finally {
      setImageBusy(false);
    }
  };

  const deleteImage = async (imageId: string) => {
    setImageBusy(true);
    try {
      await rpc.api.quizzes[":qid"].images[":imageId"]
        .$delete({ param: { qid, imageId } })
        .then(readResponse);
      changeAnswerImages((images) =>
        images.filter((image) => image.imageId !== imageId),
      );
      queryClient.removeQueries({ queryKey: quizImageQueryKey(imageId) });
    } catch {
      showImageError("画像を削除できませんでした");
    } finally {
      setImageBusy(false);
    }
  };

  const { mutate } = useMutation({
    mutationKey: ["put", "/quizzes/{qid}"],
    mutationFn: (
      input: InferRequestType<(typeof rpc.api.quizzes)[":qid"]["$put"]>,
    ) => rpc.api.quizzes[":qid"].$put(input).then(readResponse),
    onMutate: async ({ json: body, param: params }) => {
      await queryClient.cancelQueries({ queryKey: QUIZZES_QUERY_KEY });
      const previousQuizzes = takeQuerySnapshot<ApiQuiz[]>(
        queryClient,
        QUIZZES_QUERY_KEY,
      );

      queryClient.setQueriesData<ApiQuiz[] | undefined>(
        { queryKey: QUIZZES_QUERY_KEY },
        (data) =>
          data?.map((quiz) =>
            quiz.qid === params.qid
              ? {
                  ...quiz,
                  question: body.question,
                  answer: body.answer,
                  anotherAnswer: body.anotherAnswer,
                  wid: body.wid,
                  tagLabels: body.tags,
                }
              : quiz,
          ),
      );

      return { previousQuizzes };
    },
    // タグ・カテゴリ・問題集は楽観的更新では書き換えきれないので、保存できたら
    // サーバーから取り直して差し替える。演習の一覧は取り直さないため、これが無いと
    // 古い値のまま表示され、もう一度編集すると古い値で上書きしてしまう。
    onSuccess: async (_, { param }) => {
      try {
        const [fresh] = await fetchQuizzesByIds([param.qid]);
        if (fresh) replaceQuizInCaches(queryClient, fresh);
      } catch {
        // 取り直せなくても保存はできている。一覧は下の invalidateQueries で取り直す
      }
    },
    onError: (_, __, context) => {
      const rollback = context as
        | {
            previousQuizzes: QuerySnapshot<Quiz[]>;
          }
        | undefined;
      if (!rollback) return;
      restoreQuerySnapshot(queryClient, rollback.previousQuizzes);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUIZZES_QUERY_KEY });
    },
  });
  const submit = async ({
    question,
    answer,
    anotherAnswer,
    tags,
    category,
    wid,
  }: QuizEditSubmitValues) => {
    mutate(
      {
        json: {
          question,
          answer,
          anotherAnswer,
          category,
          tags,
          wid,
        },
        param: { qid },
      },
      {
        onSuccess: () => {
          notifications.show({
            title: "クイズを編集しました",
            message: "",
          });
        },
        onError: () => {
          notifications.show({
            title: "何らかの障害が発生しました",
            message: "何度も続く場合はサポート担当に問い合わせてください",
            color: "red",
          });
        },
      },
    );
    context.closeModal(id);
  };

  return (
    <>
      <QuizEditForm
        {...formProps}
        onSubmit={(v) => submit(v)}
        answerImagesEditor={
          <QuizAnswerImagesEditor
            items={answerImages.map((image, index) => ({
              id: image.imageId,
              thumbnail: (
                <QuizImage
                  qid={qid}
                  imageId={image.imageId}
                  alt={`答えの画像 ${index + 1}`}
                  w={QUIZ_IMAGE_THUMBNAIL_SIZE}
                  h={QUIZ_IMAGE_THUMBNAIL_SIZE}
                  fit="cover"
                />
              ),
            }))}
            description="追加・削除はその場で保存されます"
            busy={imageBusy}
            onAdd={addImages}
            onDelete={deleteImage}
          />
        }
      />
    </>
  );
}

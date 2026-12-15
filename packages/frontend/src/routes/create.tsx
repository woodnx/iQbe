import CsvFileImporter from "@/features/create/components/CsvFileImporter";
import { LocalImagePreview } from "@/features/quiz/components/LocalImagePreview";
import { QuizAnswerImagesEditor } from "@/features/quiz/components/QuizAnswerImagesEditor";
import QuizEditForm from "@/features/quiz/components/QuizEditForm";
import {
  QUIZ_IMAGE_THUMBNAIL_SIZE,
  acceptQuizImageFiles,
  uploadAnswerImages,
} from "@/features/quiz/quizImages";
import type { QuizInput as ApiQuizInput } from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";
import {
  QuerySnapshot,
  QUIZ_SIZES_QUERY_KEY,
  QUIZZES_QUERY_KEY,
  restoreQuerySnapshot,
  takeQuerySnapshot,
} from "@/utils/queryCache";
import { Tabs } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { InferRequestType } from "hono/client";
import { useRef, useState } from "react";

type QuizEditSubmitValues = ApiQuizInput;
type CreateQuizInput = InferRequestType<typeof rpc.api.quizzes.$post>;

export interface Element {
  question: string;
  answer: string;
  anotherAnswer?: string | null;
  category?: number;
  categoryName?: string;
  subCategoryName?: string;
  categoryError?: string;
}

export const Route = createFileRoute("/create")({
  component: RouteComponent,
});

function RouteComponent() {
  const queryClient = useQueryClient();
  const previousQuizSizesRef = useRef<QuerySnapshot<{ size: number }>>([]);
  // まだ送っていない答えの画像。クイズを作ってから、返ってきた qid に送る
  const [pendingImages, setPendingImages] = useState<
    { id: string; file: File }[]
  >([]);
  const nextImageId = useRef(0);
  const { mutate } = useMutation({
    mutationKey: ["post", "/quizzes"],
    // 画像の送信もここで行う。mutate() に渡すコールバックは画面を離れると呼ばれない
    // ことがあるが、ここなら作成直後に別の画面へ移っても送り終える。
    mutationFn: async ({
      input,
      images,
    }: {
      input: CreateQuizInput;
      images: File[];
    }) => {
      const { qid } = await rpc.api.quizzes.$post(input).then(readResponse);
      const imageProblems: string[] = [];
      await uploadAnswerImages(images, 0, {
        upload: (file) =>
          rpc.api.quizzes[":qid"].images
            .$post({ param: { qid }, form: { role: "answer", file } })
            .then(readResponse),
        onAdded: () => {},
        onProblem: (message) => imageProblems.push(message),
      });
      return { qid, imageProblems };
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: QUIZ_SIZES_QUERY_KEY });

      const previousQuizSizes = takeQuerySnapshot<{ size: number }>(
        queryClient,
        QUIZ_SIZES_QUERY_KEY,
      );
      previousQuizSizesRef.current = previousQuizSizes;

      previousQuizSizes.forEach(([key, data]) => {
        queryClient.setQueryData<{ size: number } | undefined>(key, () =>
          data ? { ...data, size: data.size + 1 } : data,
        );
      });
    },
    onSuccess: ({ imageProblems }) => {
      if (imageProblems.length > 0) {
        // クイズはできているので、画像だけ編集から追加し直してもらう
        notifications.show({
          title:
            "新しいクイズを追加しましたが、画像の一部を追加できませんでした",
          message: `${imageProblems.join("、")}。編集から追加し直してください`,
          color: "yellow",
        });
        return;
      }
      notifications.show({
        title: "新しいクイズを追加しました",
        message: "",
      });
    },
    onError: () => {
      restoreQuerySnapshot(queryClient, previousQuizSizesRef.current);
      notifications.show({
        title: "何らかの障害が発生しました",
        message: "何度も続く場合はサポート担当に問い合わせてください",
        color: "red",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUIZZES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: QUIZ_SIZES_QUERY_KEY });
    },
  });

  const submit = ({
    question,
    answer,
    anotherAnswer,
    category,
    tags,
    wid,
  }: QuizEditSubmitValues) => {
    mutate({
      input: {
        json: {
          question,
          answer,
          anotherAnswer,
          category,
          tags,
          wid,
        },
      },
      images: pendingImages.map((image) => image.file),
    });
    // フォームの入力と同じく、次のクイズのために空にする
    setPendingImages([]);
  };

  const addPendingImages = (files: File[]) => {
    const { accepted, problems } = acceptQuizImageFiles(
      files,
      pendingImages.length,
    );
    for (const problem of problems)
      notifications.show({ title: problem, message: "", color: "red" });
    setPendingImages((images) => [
      ...images,
      ...accepted.map((file) => ({
        id: String(nextImageId.current++),
        file,
      })),
    ]);
  };

  return (
    <>
      <Tabs defaultValue="single">
        <Tabs.List grow>
          <Tabs.Tab value="single">シングル</Tabs.Tab>
          <Tabs.Tab value="file">CSVファイル</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="single" pt="xs">
          <QuizEditForm
            question=""
            answer=""
            mb={16}
            p="md"
            radius="lg"
            onSubmit={submit}
            answerImagesEditor={
              <QuizAnswerImagesEditor
                items={pendingImages.map((image, index) => ({
                  id: image.id,
                  thumbnail: (
                    <LocalImagePreview
                      file={image.file}
                      alt={`答えの画像 ${index + 1}`}
                      w={QUIZ_IMAGE_THUMBNAIL_SIZE}
                      h={QUIZ_IMAGE_THUMBNAIL_SIZE}
                      fit="cover"
                    />
                  ),
                }))}
                description="クイズを追加すると一緒に保存されます"
                onAdd={addPendingImages}
                onDelete={(id) =>
                  setPendingImages((images) =>
                    images.filter((image) => image.id !== id),
                  )
                }
              />
            }
          />
        </Tabs.Panel>
        <Tabs.Panel value="file" pt="xs">
          <CsvFileImporter />
        </Tabs.Panel>
      </Tabs>
    </>
  );
}

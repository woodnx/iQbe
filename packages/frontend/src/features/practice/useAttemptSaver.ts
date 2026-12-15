import {
  REJECTION_MESSAGES,
  type RejectedStatus,
  toRejectedStatus,
} from "@/features/practice/practiceSaveRejection";
import type { Quiz } from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";
import {
  QUIZZES_QUERY_KEY,
  QuerySnapshot,
  restoreQuerySnapshot,
  takeQuerySnapshot,
} from "@/utils/queryCache";
import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { InferRequestType } from "hono/client";
import { useRef, useState } from "react";

type PracticeRequest = InferRequestType<typeof rpc.api.practice.$post>;

/** 送る解答。clientAttemptId は hook が付け、再送でも同じ値を使う。 */
export type AttemptAnswer = Omit<PracticeRequest["json"], "clientAttemptId">;

export type AttemptSaveState = "idle" | "saving" | "failed" | "rejected";

interface PendingAttempt<C> {
  input: PracticeRequest;
  /** 保存後の進行に使う、画面ごとの情報（次の番号、やめるかどうかなど）。 */
  context: C;
  /** サーバーへの保存が済んだか。済んでいれば、再試行では進行だけをやり直す。 */
  recorded: boolean;
}

interface Options<C> {
  /** 解答の保存が確定したときに一度だけ呼ぶ。進行の再試行では呼ばない。 */
  onRecorded?: (answer: AttemptAnswer, context: C) => void;
  /** 保存の後の進行。失敗すると「もう一度保存する」で、解答を再送せずにこれだけをやり直す。 */
  onSaved: (context: C) => Promise<void>;
  /** 拒否された解答を保存せずに進めるとき（401 を除く。401 は hook がログイン画面へ移す）。 */
  onDiscarded: (context: C) => Promise<void>;
}

/**
 * 解答を保存し、保存に成功するまで次へ進ませない。
 *
 * - 保存が確定するまで同じ解答（同じ clientAttemptId）を持ち続け、再送でもそれを送る。
 * - 保存中・失敗・拒否の間は、ほかの解答を受け付けない。
 * - 400・401・404・409 は同じ内容では成功しないため再送させず、進めるかを利用者に選ばせる。
 *
 * 状態は ref に持つ。描画の前の連打や、古い描画で作られたコールバックからの呼び出しでも、
 * 同じ判断をするため。
 */
export function useAttemptSaver<C>({
  onRecorded,
  onSaved,
  onDiscarded,
}: Options<C>) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pendingAttempt = useRef<PendingAttempt<C> | null>(null);
  const saving = useRef(false);
  const rejectedStatus = useRef<RejectedStatus | null>(null);
  const [saveState, setSaveState] = useState<AttemptSaveState>("idle");
  const [shownRejectedStatus, setShownRejectedStatus] =
    useState<RejectedStatus | null>(null);

  const { mutateAsync } = useMutation({
    mutationKey: ["post", "/practice"],
    mutationFn: (input: PracticeRequest) =>
      rpc.api.practice.$post(input).then(readResponse),
    onMutate: async ({ json: body }) => {
      await queryClient.cancelQueries({ queryKey: QUIZZES_QUERY_KEY });
      const previousQuizzes = takeQuerySnapshot<Quiz[]>(
        queryClient,
        QUIZZES_QUERY_KEY,
      );

      queryClient.setQueriesData<Quiz[] | undefined>(
        { queryKey: QUIZZES_QUERY_KEY },
        (data) =>
          data?.map((quiz) => {
            if (quiz.qid === body.qid)
              return {
                ...quiz,
                total: quiz.total + 1,
                right: body.judgement === 1 ? quiz.right + 1 : quiz.right,
                judgement: body.judgement,
              };
            else return quiz;
          }),
      );

      return { previousQuizzes };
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
      // Keep the current practice list stable; refresh it on the next visit.
      queryClient.invalidateQueries({
        queryKey: QUIZZES_QUERY_KEY,
        refetchType: "none",
      });
    },
  });

  const clearPendingAttempt = () => {
    pendingAttempt.current = null;
    rejectedStatus.current = null;
    setShownRejectedStatus(null);
    setSaveState("idle");
  };

  const save = async () => {
    const attempt = pendingAttempt.current;
    // Guard synchronously, including clicks before React renders disabled controls.
    if (!attempt || saving.current || rejectedStatus.current !== null) return;
    saving.current = true;
    setSaveState("saving");

    try {
      if (!attempt.recorded) {
        await mutateAsync(attempt.input);
        attempt.recorded = true;
        const { clientAttemptId: _, ...answer } = attempt.input.json;
        onRecorded?.(answer, attempt.context);
      }

      await onSaved(attempt.context);
      clearPendingAttempt();
    } catch (error) {
      const rejection = attempt.recorded ? null : toRejectedStatus(error);
      if (rejection !== null) {
        rejectedStatus.current = rejection;
        setShownRejectedStatus(rejection);
        setSaveState("rejected");
        notifications.show({ ...REJECTION_MESSAGES[rejection], color: "red" });
        return;
      }
      setSaveState("failed");
      notifications.show({
        title: "保存に失敗しました",
        message: attempt.recorded
          ? "解答は保存済みです。「もう一度保存する」で演習の進行を再開できます。"
          : "解答の保存を確認できませんでした。「もう一度保存する」で同じ解答を再送できます。",
        color: "red",
      });
    } finally {
      saving.current = false;
    }
  };

  // 拒否された解答を新しい clientAttemptId で自動送信しないのは、409 の原因や削除済みの
  // 問題を解決せず、利用者の意図しない別の解答を作り得るため。進めるかは利用者が選ぶ。
  // 401 ではこの解答を保存せずにログイン画面へ移る（演習の進行は進めないので、
  // 中断データから再開すると同じ問題から解き直せる）。
  const discard = async () => {
    const attempt = pendingAttempt.current;
    const rejection = rejectedStatus.current;
    if (!attempt || rejection === null || saving.current) return;
    saving.current = true;
    try {
      if (rejection === 401) {
        await router.navigate({ to: "/login" });
      } else {
        await onDiscarded(attempt.context);
      }
      clearPendingAttempt();
    } catch {
      notifications.show({
        title: "演習の進行に失敗しました",
        message: "もう一度お試しください。",
        color: "red",
      });
    } finally {
      saving.current = false;
    }
  };

  /** 解答を保存する。保存が確定していない解答があるうちは、新しい解答を受け付けない。 */
  const record = async (answer: AttemptAnswer, context: C) => {
    if (pendingAttempt.current) return;
    pendingAttempt.current = {
      input: { json: { ...answer, clientAttemptId: crypto.randomUUID() } },
      context,
      recorded: false,
    };
    await save();
  };

  return {
    saveState,
    rejectedStatus: shownRejectedStatus,
    /** 保存が確定していない解答があるか。描画を待たずに判断できるよう、関数で返す。 */
    hasPendingAttempt: () => pendingAttempt.current !== null,
    record,
    retry: save,
    discard,
  };
}

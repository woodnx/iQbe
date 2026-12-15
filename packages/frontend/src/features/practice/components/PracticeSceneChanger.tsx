import FilteringModal from "@/features/filtering/components/FilteringModal";
import FilteringModalButton from "@/features/filtering/components/FilteringModalButton";
import PracticeQuitModal from "@/features/practice/components/PracticeQuitModal";
import { PracticeQuizController } from "@/features/practice/components/PracticeQuizController";
import { PracticeQuizIntro } from "@/features/practice/components/PracticeQuizIntro";
import PracticeResultModal from "@/features/practice/components/PracticeResultModal";
import { PracticeSaveStatus } from "@/features/practice/components/PracticeSaveStatus";
import { useAttemptSaver } from "@/features/practice/useAttemptSaver";
import { useTimer } from "@/hooks";
import { usePreferences } from "@/hooks/usePreferences";
import { db } from "@/plugins/db";
import type { Quiz as ApiQuiz } from "@/utils/api-types";
import { Group, Loader, Overlay, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

type Quiz = ApiQuiz;
export type Scene = "preparation" | "ready" | "quizzing" | "result";

/** 解答の保存後にどう進むか。 */
interface AttemptContext {
  action: "next" | "quit";
  nextNumber: number;
}

interface Props {
  quizzes?: Quiz[];
  size: number;
  shuffledList: number[];
  isTransfer?: boolean;
  initialIndex: number;
  resumeId?: number;
  onFilter?: () => void;
  onJudge?: () => void;
}

export default function PracticeSceneChanger({
  quizzes,
  size,
  shuffledList,
  isTransfer = false,
  initialIndex,
  resumeId,
  onFilter = () => {},
}: Props) {
  const search = useSearch({ from: "/practice" });
  const { preferences } = usePreferences();
  const startImmediately =
    resumeId !== undefined || isTransfer || search.seed != null;
  const [nowNumber, setNowNumber] = useState(initialIndex);

  const [scene, setScene] = useState<Scene>(
    initialIndex >= (quizzes?.length ?? Infinity)
      ? "result"
      : startImmediately
        ? "ready"
        : "preparation",
  );
  const [startTrigger, setStartTrigger] = useState(startImmediately);
  const [filtering, filter] = useDisclosure(false);
  const openFilter = filter.open;
  const [_, result] = useDisclosure(false);
  const router = useRouter();

  // 「やめる」経路で送る押し位置。別の問題の位置を送らないよう、表示中の問題と組にする。
  const pressedWord = useRef<{ qid: string; position: number } | null>(null);
  // 同じ問題へ戻った場合も、子コンポーネントの押し位置と入力状態を作り直すための世代。
  const [attemptGeneration, setAttemptGeneration] = useState(0);
  const queryClient = useQueryClient();
  const [rightList, setRightList] = useState<string[]>([]);
  const quiz = quizzes ? quizzes[shuffledList[nowNumber]] : null;
  const maxQuizSize = quizzes?.length || 0;

  const delay = useTimer(500, 100, () => setScene("quizzing"));

  // 保存後の進行。拒否された解答を破棄して進むときも同じ。
  const proceed = async ({ action, nextNumber }: AttemptContext) => {
    if (action === "quit") {
      await router.navigate({ to: "/" });
    } else {
      await advanceTo(nextNumber);
    }
  };
  const saver = useAttemptSaver<AttemptContext>({
    onRecorded: (answer) => {
      if (answer.judgement === 1) {
        setRightList((previous) => [...previous, answer.qid]);
      }
    },
    onSaved: proceed,
    onDiscarded: proceed,
  });
  const { saveState } = saver;

  useEffect(() => {
    if (!startImmediately) openFilter();
  }, [startImmediately, openFilter]);

  const resetAttempt = () => {
    pressedWord.current = null;
    setAttemptGeneration((generation) => generation + 1);
  };

  const resolveQuitPressedWord = () =>
    pressedWord.current !== null && pressedWord.current.qid === quiz?.qid
      ? pressedWord.current.position
      : -1;

  const toFilter = (
    wids?: string | string[],
    keyword?: string,
    keywordOption?: number,
    categories?: number | number[],
    tags?: string | string[],
    tagMatchAll?: boolean,
    maxView?: number,
  ) => {
    if (saver.hasPendingAttempt()) return;
    const seed = search.seed ?? Math.floor(Math.random() * 100000);
    router.navigate({
      to: "/practice",
      search: (old) => ({
        ...old,
        page: 1,
        seed,
        maxView,
        wids,
        keyword,
        keywordOption,
        categories,
        tags,
        tagMatchAll,
      }),
      replace: true,
    });
    filter.close();
    onFilter();
    resetAttempt();
    setNowNumber(0);
    setStartTrigger(true);
    setScene("ready");
  };

  const advanceTo = async (nextNumber: number) => {
    if (resumeId !== undefined) {
      await db.practiceSessions.update(resumeId, {
        currentIndex: nextNumber,
        updatedAt: new Date(),
      });
      await queryClient.invalidateQueries({
        queryKey: ["practiceSession", resumeId],
      });
    }
    resetAttempt();
    if (nextNumber >= maxQuizSize) {
      setScene("result");
    } else {
      setNowNumber(nextNumber);
      setScene("ready");
    }
  };

  const record = async (
    judgement: number,
    pressedWord: number,
    action: "next" | "quit",
  ) => {
    if (!quiz) return;
    await saver.record(
      { qid: quiz.qid, judgement, pressedWord },
      { action, nextNumber: nowNumber + 1 },
    );
  };

  return (
    <>
      {scene == "ready" ? (
        <Overlay fixed center>
          {!quiz || !startTrigger ? (
            <Loader variant="dots" />
          ) : (
            <PracticeQuizIntro ta="center" onFinish={delay.start} />
          )}
        </Overlay>
      ) : null}
      <FilteringModal
        isFilterKeyword={true}
        initialMaxView={preferences.practiceQuizCount}
        opened={filtering}
        onSubmit={toFilter}
        onClose={toFilter}
      />
      <PracticeResultModal
        rightTotal={rightList.length}
        quizzesTotal={maxQuizSize || 1}
        isTransfer={isTransfer}
        canNext={
          quizzes && search.maxView && search.page
            ? Math.ceil(size / search.maxView) >= search.page + 1
            : false
        }
        opened={scene == "result"}
        onClose={result.close}
        onRetry={() => {
          resetAttempt();
          setScene("ready");
          setNowNumber(0);
        }}
        onNext={() => {
          router.navigate({
            to: "/practice",
            search: (old) => ({
              ...old,
              page: old?.page ? old.page + 1 : 0,
            }),
            replace: true,
          });
          resetAttempt();
          setScene("ready");
          setNowNumber(0);
        }}
        onTry={filter.open}
        onQuit={() => router.navigate({ to: "/" })}
      />
      <PracticeSaveStatus
        state={saveState}
        rejectedStatus={saver.rejectedStatus}
        onRetry={saver.retry}
        onDiscard={saver.discard}
      />
      <Group justify="space-between">
        <FilteringModalButton
          disabled={saveState !== "idle"}
          initialMaxView={preferences.practiceQuizCount}
          onSubmit={toFilter}
        />
        <PracticeQuitModal
          disabled={saveState !== "idle"}
          onJudge={(j) => record(j, resolveQuitPressedWord(), "quit")}
        />
      </Group>
      <Text ta="center">
        <Text span fz={28} fw={700}>
          {nowNumber + 1}
        </Text>
        <Text span fz={18} fw={500}>
          {" "}
          {`/ ${maxQuizSize} 問目`}
        </Text>
      </Text>
      {quiz && (
        <PracticeQuizController
          key={`${quiz.qid}:${attemptGeneration}`}
          quiz={quiz}
          scene={scene}
          ignoreLimit={3000}
          countLimit={preferences.thinkingCountdownSeconds * 1000}
          disabled={saveState !== "idle"}
          onJudge={(j, w) => record(j, w, "next")}
          onPressedWordChange={(position) => {
            pressedWord.current = { qid: quiz.qid, position };
          }}
        />
      )}
    </>
  );
}

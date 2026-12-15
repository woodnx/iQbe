import PracticeQuitModal from "@/features/practice/components/PracticeQuitModal";
import { PracticeQuizController } from "@/features/practice/components/PracticeQuizController";
import { PracticeQuizIntro } from "@/features/practice/components/PracticeQuizIntro";
import { PracticeSaveStatus } from "@/features/practice/components/PracticeSaveStatus";
import type { Scene } from "@/features/practice/components/PracticeSceneChanger";
import { useAttemptSaver } from "@/features/practice/useAttemptSaver";
import { useShownQuiz } from "@/features/quiz/quizCache";
import { useTimer } from "@/hooks";
import { usePreferences } from "@/hooks/usePreferences";
import type { SmartReviewItem, TodayReview } from "@/utils/api-types";
import {
  Alert,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Overlay,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { type ComponentProps, useCallback, useRef, useState } from "react";
import { loadSmartReview, type SmartReviewStep } from "../loadSmartReview";
import { useReviewRound } from "../useReviewRound";
import { QuizPositionLabel } from "./QuizPositionLabel";
import SmartReviewWaiting from "./SmartReviewWaiting";

/** 解答の保存後にどう進むか。 */
interface AttemptContext {
  action: "next" | "quit";
  /** 答えた項目と、その問題を出したときの応答の項目。何問目かを数えるのに使う。 */
  itemId: string;
  items: readonly SmartReviewItem[];
}

/** 今日の復習の進捗。ReviewSession の件数ではなく、いつも today で示す。 */
function TodayProgress({ today }: { today: TodayReview }) {
  return (
    <Text ta="center">
      <Text span fz={38} fw={700}>
        {today.resolvedCount}
      </Text>
      <Text span fz={18} fw={500}>
        {" "}
        / {today.targetCount} 問
      </Text>
    </Text>
  );
}

function Finished({
  title,
  today,
  onHome,
}: {
  title: string;
  today?: TodayReview;
  onHome: () => void;
}) {
  return (
    <Card radius="lg" p="xl">
      <Stack align="center" gap="sm">
        <Title order={2}>{title}</Title>
        {today && <TodayProgress today={today} />}
        <Button onClick={onHome}>ホームへ戻る</Button>
      </Stack>
    </Card>
  );
}

/**
 * 表示中の問題を、演習中の編集が書き換えた内容に合わせて出す。今日の復習は問題を
 * 一覧のキャッシュに置かないため、表示する 1 問をキャッシュ経由で読む。
 */
function ShownQuizController({
  quiz,
  scope,
  ...props
}: ComponentProps<typeof PracticeQuizController> & { scope: string }) {
  return <PracticeQuizController quiz={useShownQuiz(quiz, scope)} {...props} />;
}

export default function SmartReviewScreen() {
  const router = useRouter();
  const { preferences } = usePreferences();
  // 画面を開いたときだけ開始 API を呼ぶ。以降は取得 API で読んだ結果を latest に置く。
  const initial = useQuery({
    queryKey: ["smart-review", "start"],
    queryFn: () => loadSmartReview("start"),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [latest, setLatest] = useState<SmartReviewStep | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const step = latest ?? initial.data;

  const [scene, setScene] = useState<Scene>("ready");
  const delay = useTimer(500, 100, () => setScene("quizzing"));
  // 同じ問題をもう一度出すとき（解き直し）も、問題の表示と押した位置を作り直すための世代。
  const [generation, setGeneration] = useState(0);
  // 「やめる」経路で送る押し位置。別の問題の位置を送らないよう、表示中の問題と組にする。
  const pressedWord = useRef<{ itemId: string; position: number } | null>(null);

  const goHome = useCallback(() => router.navigate({ to: "/" }), [router]);
  const round = useReviewRound();

  const show = (next: SmartReviewStep) => {
    pressedWord.current = null;
    setGeneration((value) => value + 1);
    setLatest(next);
    setScene("ready");
  };

  // 保存後の進行。拒否された解答を破棄して進むときも同じ。
  // 取得 API の失敗は投げ返し、useAttemptSaver の「もう一度保存する」で進行だけをやり直す。
  const proceed = async ({ action, itemId, items }: AttemptContext) => {
    round.recordAnswer(items, itemId);
    if (action === "quit") {
      await goHome();
      return;
    }
    show(await loadSmartReview("current"));
  };
  const saver = useAttemptSaver<AttemptContext>({
    onSaved: proceed,
    onDiscarded: proceed,
  });
  const { saveState } = saver;

  const finishWaiting = async () => {
    try {
      show(await loadSmartReview("current"));
    } catch {
      setLoadFailed(true);
    }
  };

  const reload = async () => {
    setLoadFailed(false);
    setLatest(null);
    pressedWord.current = null;
    setGeneration((value) => value + 1);
    setScene("ready");
    await initial.refetch();
  };

  if (initial.isError || loadFailed || step?.view.kind === "ERROR") {
    return (
      <Alert color="red" title="スマート復習を読み込めませんでした">
        <Text>通信状態を確認して、もう一度お試しください。</Text>
        <Group mt="sm">
          <Button onClick={reload}>再読み込み</Button>
          <Button variant="outline" onClick={goHome}>
            ホームへ戻る
          </Button>
        </Group>
      </Alert>
    );
  }

  if (!step || (latest === null && initial.isFetching)) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  if (step.view.kind === "COMPLETED") {
    return (
      <Finished title="今日の復習完了" today={step.today} onHome={goHome} />
    );
  }
  if (step.view.kind === "NONE") {
    return <Finished title="今日の復習対象はありません" onHome={goHome} />;
  }
  if (step.view.kind === "WAITING") {
    return (
      <SmartReviewWaiting
        key={generation}
        waitMs={step.view.waitMs}
        today={step.today}
        onFinish={finishWaiting}
        onQuit={goHome}
      />
    );
  }

  const { item, isRetry, items, quiz } = step.view;
  const record = async (
    judgement: number,
    position: number,
    action: AttemptContext["action"],
  ) => {
    await saver.record(
      {
        qid: quiz.qid,
        judgement,
        pressedWord: position,
        reviewSessionItemId: item.itemId,
      },
      { action, itemId: item.itemId, items },
    );
  };
  const resolveQuitPressedWord = () =>
    pressedWord.current?.itemId === item.itemId
      ? pressedWord.current.position
      : -1;

  return (
    <>
      {scene === "ready" ? (
        <Overlay fixed center>
          <PracticeQuizIntro ta="center" onFinish={delay.start} />
        </Overlay>
      ) : null}
      <PracticeSaveStatus
        state={saveState}
        rejectedStatus={saver.rejectedStatus}
        onRetry={saver.retry}
        onDiscard={saver.discard}
      />
      <Group justify="space-between">
        <Text fw={700}>今日の復習</Text>
        <PracticeQuitModal
          disabled={saveState !== "idle"}
          onJudge={(judgement) =>
            record(judgement, resolveQuitPressedWord(), "quit")
          }
        />
      </Group>
      <Stack gap="xs" mb="xs">
        <QuizPositionLabel position={round.positionOf(items)} />
        {isRetry && (
          <Center>
            <Badge color="orange" variant="light">
              解き直し
            </Badge>
          </Center>
        )}
      </Stack>
      <ShownQuizController
        key={`${item.itemId}:${generation}`}
        scope={`${item.itemId}:${generation}`}
        quiz={quiz}
        scene={scene}
        ignoreLimit={3000}
        countLimit={preferences.thinkingCountdownSeconds * 1000}
        disabled={saveState !== "idle"}
        onJudge={(judgement, position) => record(judgement, position, "next")}
        onPressedWordChange={(position) => {
          pressedWord.current = { itemId: item.itemId, position };
        }}
      />
    </>
  );
}

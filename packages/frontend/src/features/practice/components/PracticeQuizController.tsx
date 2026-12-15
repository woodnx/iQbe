import { useIsMobile } from "@/contexts/isMobile";
import {
  isOwnQuiz,
  openQuizEditModal,
} from "@/features/quiz/openQuizEditModal";
import type { Quiz as ApiQuiz } from "@/utils/api-types";
import {
  alpha,
  Box,
  BoxProps,
  Button,
  Center,
  Container,
  Group,
} from "@mantine/core";
import { useElementSize } from "@mantine/hooks";
import {
  IconChevronsRight,
  IconPlaystationCircle,
  IconX,
} from "@tabler/icons-react";
import { useState } from "react";
import { PAGE_BACKGROUND_COLOR } from "../pageBackground";
import { PracticeQuizButton } from "./PracticeQuizButton";
import { PracticeQuizInfo } from "./PracticeQuizInfo";
import { Scene } from "./PracticeSceneChanger";
import { PracticeTypewriteQuiz } from "./PracticeTypewriteQuiz";

type Quiz = ApiQuiz;
export type QuizScene =
  | "preparation"
  | "typewriting"
  | "pressed"
  | "ignored"
  | "judging";

interface Props extends BoxProps {
  quiz: Quiz;
  scene: Scene;
  ignoreLimit: number;
  countLimit: number;
  canTypewrite?: boolean;
  disabled?: boolean;
  onJudge: (judgement: number, pressedWord: number) => void;
  onPressedWordChange?: (pressedWord: number) => void;
}

export function PracticeQuizController({
  quiz,
  scene,
  ignoreLimit,
  countLimit,
  onJudge,
  onPressedWordChange,
  disabled = false,
  ...others
}: Props) {
  const [quizScene, setScene] = useState<QuizScene>(
    scene === "quizzing" ? "typewriting" : "preparation",
  );
  const [pressedWord, setPressedWord] = useState(-1);
  // スマホでは画面下に固定する帯が画面を広く覆わないよう、ボタンを小さくする
  // （早押しボタンの画像は 400×350 なので、幅 175 で高さ約 153px）
  const isMobile = useIsMobile();
  // 固定した帯は高さを持たないので、同じ高さの余白を置いて答えの最後が隠れないようにする
  const { ref: controlsRef, height: controlsHeight } = useElementSize();
  const controlSize = isMobile
    ? { judge: "lg", pressButtonWidth: 175, gap: "xs" }
    : { judge: "xl", pressButtonWidth: 280, gap: "sm" };
  const [previousScene, setPreviousScene] = useState(scene);

  if (scene !== previousScene) {
    setPreviousScene(scene);
    if (scene === "quizzing") {
      setScene("typewriting");
    }
  }

  const pressed = () => {
    if (disabled) return;
    setScene("pressed");
  };

  const judge = (judge: number) => {
    if (disabled) return;
    onJudge(judge, pressedWord);
    setScene("preparation");
    setPressedWord(-1);
    onPressedWordChange?.(-1);
  };

  return (
    <>
      {/*
        問題文と答えの中の Overlay（z-index 100〜200）を、この枠の中に閉じ込める。
        閉じ込めないと、スクロールしたときに下に固定したボタンの上へ重なる。
      */}
      <Box style={{ isolation: "isolate" }}>
        <PracticeTypewriteQuiz
          question={quiz.question}
          quizScene={quizScene}
          visible={quizScene !== "pressed"}
          ignoreLimit={ignoreLimit}
          countLimit={countLimit}
          onTypewrited={() => setScene("ignored")}
          onIgnored={() => setScene("judging")}
          onCounted={() => setScene("judging")}
          onPressed={(pressedWord) => {
            setPressedWord(pressedWord);
            onPressedWordChange?.(pressedWord);
          }}
        />
        <PracticeQuizInfo
          qid={quiz.qid}
          answer={quiz.answer}
          anotherAnswer={quiz.anotherAnswer || undefined}
          answerImages={quiz.answerImages ?? undefined}
          workbook={quiz.workbook || undefined}
          isFavorite={quiz.isFavorite}
          registeredMylist={quiz?.registerdMylist || []}
          visible={quizScene == "judging"}
          onEdit={isOwnQuiz(quiz) ? () => openQuizEditModal(quiz) : undefined}
        />
      </Box>
      <Box h={controlsHeight} />
      {/*
        判定ボタンと早押しボタンは、常に画面下（スマホではナビゲーションの上）に固定する。
        左右はページの本文（AppShell.Main の余白と Container size="md"）にそろえる。
      */}
      <Box
        ref={controlsRef}
        pos="fixed"
        left="var(--app-shell-navbar-offset, 0rem)"
        right={0}
        bottom="var(--app-shell-footer-offset, 0rem)"
        // 背景を半透明にして、帯の下を通る問題文や画像をぼかして見せる。
        // 不透明だと後ろが見えないので、ブラーをかけても見た目が変わらない
        bg={alpha(PAGE_BACKGROUND_COLOR, 0.7)}
        px="md"
        style={{
          zIndex: 1,
          backdropFilter: "blur(6px)",
          // 古い iPhone の Safari は接頭辞の付いた指定しか認識しない
          WebkitBackdropFilter: "blur(6px)",
        }}
      >
        <Container size="md" px={0} py={controlSize.gap}>
          <Group justify="center" grow {...others}>
            <Button
              fullWidth
              size={controlSize.judge}
              radius="md"
              color="red"
              onClick={() => judge(1)}
              disabled={
                disabled || quizScene !== "judging" || pressedWord == -1
              }
            >
              <IconPlaystationCircle />
            </Button>
            <Button
              fullWidth
              size={controlSize.judge}
              radius="md"
              color="gray"
              onClick={() => judge(2)}
              disabled={disabled || quizScene !== "judging" || pressedWord >= 0}
            >
              <IconChevronsRight />
            </Button>
            <Button
              fullWidth
              size={controlSize.judge}
              radius="md"
              color="blue"
              onClick={() => judge(0)}
              disabled={
                disabled || quizScene !== "judging" || pressedWord == -1
              }
            >
              <IconX />
            </Button>
          </Group>
          <Center mt={controlSize.gap}>
            <PracticeQuizButton
              w={controlSize.pressButtonWidth}
              onClick={pressed}
              disabled={
                disabled ||
                (quizScene !== "typewriting" && quizScene !== "ignored")
              }
            />
          </Center>
        </Container>
      </Box>
    </>
  );
}

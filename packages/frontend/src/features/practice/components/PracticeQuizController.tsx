import {
  isOwnQuiz,
  openQuizEditModal,
} from "@/features/quiz/openQuizEditModal";
import type { Quiz as ApiQuiz } from "@/utils/api-types";
import { BoxProps, Button, Center, Group } from "@mantine/core";
import {
  IconChevronsRight,
  IconPlaystationCircle,
  IconX,
} from "@tabler/icons-react";
import { useState } from "react";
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
      <Group justify="center" grow {...others}>
        <Button
          fullWidth
          size="xl"
          radius="md"
          color="red"
          onClick={() => judge(1)}
          disabled={disabled || quizScene !== "judging" || pressedWord == -1}
        >
          <IconPlaystationCircle />
        </Button>
        <Button
          fullWidth
          size="xl"
          radius="md"
          color="gray"
          onClick={() => judge(2)}
          disabled={disabled || quizScene !== "judging" || pressedWord >= 0}
        >
          <IconChevronsRight />
        </Button>
        <Button
          fullWidth
          size="xl"
          radius="md"
          color="blue"
          onClick={() => judge(0)}
          disabled={disabled || quizScene !== "judging" || pressedWord == -1}
        >
          <IconX />
        </Button>
      </Group>
      <Center mt="sm">
        <PracticeQuizButton
          w={280}
          onClick={pressed}
          disabled={
            disabled || (quizScene !== "typewriting" && quizScene !== "ignored")
          }
        />
      </Center>
    </>
  );
}

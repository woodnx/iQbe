import type { Quiz as ApiQuiz } from "@/utils/api-types";
import { Box, BoxProps, Button, Card, Flex, Group, Text } from "@mantine/core";
import { IconPhoto } from "@tabler/icons-react";
import { useState } from "react";
import QuizDetailsMenu from "./QuizDetailesMenu";
import QuizFavoriteButton from "./QuizFavoriteButton";
import { QuizImage } from "./QuizImage";
import QuizMylistButton from "./QuizMylistButton";
import { QuizWorkbookBadge } from "./QuizWorkbookBadge";

type Quiz = ApiQuiz;

interface Props extends BoxProps {
  index: number;
  quiz: Quiz;
  coloring?: boolean;
  isHidden?: boolean;
}

const defineColor = (judgement: number) => {
  if (judgement == 0) return "4px solid blue.2";
  else if (judgement == 1) return "4px solid red.2";
  else return "4px solid gray.5";
};

export default function QuizCard({
  index,
  quiz,
  coloring,
  isHidden = false,
  ...others
}: Props) {
  const [innerIsHidden, setInnerIsHidden] = useState(isHidden);
  // 一覧には最大 100 問並ぶので、画像は押されたときだけ描画して取得する
  const [showsImages, setShowsImages] = useState(false);
  const answerImages = quiz.answerImages ?? [];
  const color =
    coloring && quiz.judgement != null
      ? defineColor(quiz.judgement)
      : undefined;

  const hiddenButton = (
    <Button size="xs" color="violet.4" onClick={() => setInnerIsHidden(false)}>
      解答を表示
    </Button>
  );

  return (
    <Card radius="lg" bd={color} {...others}>
      <Group justify="space-between">
        <Text>No.{index}</Text>
        <QuizFavoriteButton
          isFavorite={quiz.isFavorite}
          qid={quiz.qid}
          key={quiz.qid}
        />
      </Group>
      <Text pt={10}>{quiz.question}</Text>
      <Text ta="right" pt={10}>
        {innerIsHidden ? hiddenButton : quiz.answer}
      </Text>
      {!innerIsHidden && (
        <Text pt={5} ta="right" c="gray" fz="sm">
          {quiz.anotherAnswer}
        </Text>
      )}
      {!innerIsHidden && answerImages.length > 0 && (
        <Box pt={5}>
          <Group justify="flex-end">
            <Button
              size="xs"
              variant="subtle"
              color="gray"
              leftSection={<IconPhoto size={14} />}
              onClick={() => setShowsImages((shows) => !shows)}
            >
              {showsImages
                ? "画像を隠す"
                : `画像を表示（${answerImages.length}枚）`}
            </Button>
          </Group>
          {showsImages && (
            <Group justify="flex-end" gap="xs" pt={5}>
              {answerImages.map((image, i) => (
                <QuizImage
                  key={image.imageId}
                  qid={quiz.qid}
                  imageId={image.imageId}
                  alt={`答えの画像 ${i + 1}`}
                  w={120}
                  h={120}
                  fit="contain"
                  bg="gray.1"
                />
              ))}
            </Group>
          )}
        </Box>
      )}
      <Flex justify="space-between" align="center" pt={5}>
        <QuizMylistButton
          qid={quiz.qid}
          registerdMylists={quiz.registerdMylist || []}
        />
        <Group>
          {quiz.workbook ? (
            <QuizWorkbookBadge workbook={quiz.workbook} />
          ) : null}
          <QuizDetailsMenu quiz={quiz} />
        </Group>
      </Flex>
    </Card>
  );
}

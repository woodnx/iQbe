import { useIsMobile } from "@/contexts/isMobile";
import QuizFavoriteButton from "@/features/quiz/components/QuizFavoriteButton";
import { QuizImage } from "@/features/quiz/components/QuizImage";
import QuizMylistButton from "@/features/quiz/components/QuizMylistButton";
import { QuizWorkbookBadge } from "@/features/quiz/components/QuizWorkbookBadge";
import type {
  Mylist as ApiMylist,
  Workbook as ApiWorkbook,
} from "@/utils/api-types";
import {
  ActionIcon,
  Box,
  BoxProps,
  Group,
  Overlay,
  ScrollArea,
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { PAGE_BACKGROUND_COLOR } from "../pageBackground";

type Mylist = ApiMylist;
type Workbook = ApiWorkbook;

interface Props extends BoxProps {
  qid: string;
  answer: string;
  anotherAnswer?: string;
  /** 答えの画像（表示順）。 */
  answerImages?: { imageId: string }[];
  workbook?: Workbook;
  isFavorite?: boolean;
  registeredMylist?: Mylist[];
  visible: boolean;
  // 渡されたときだけ編集ボタンを出す（自分が作ったクイズのみ）
  onEdit?: () => void;
}

export function PracticeQuizInfo({
  qid,
  answer,
  anotherAnswer,
  answerImages = [],
  workbook,
  isFavorite = false,
  registeredMylist = [],
  visible,
  onEdit,
  ...other
}: Props) {
  const isMobile = useIsMobile();
  // 読み込みの前後で高さが変わって判定ボタンが動かないよう、決まった大きさの枠に収める
  const imageSize = isMobile ? 120 : 180;

  return (
    // 答えを隠す Overlay をこの枠の中に収めるため、位置の基準にする（Card と同じ）。
    <Box {...other} pos="relative" py="md">
      <Group justify="space-between">
        <Stack gap={1}>
          <Text fz={isMobile ? "lg" : "xl"} fw="bold">
            {answer}
          </Text>
          {anotherAnswer && (
            <Text fz={isMobile ? "xs" : "sm"} c="gray">
              {anotherAnswer}
            </Text>
          )}
        </Stack>

        <Group gap="xs">
          {onEdit ? (
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label="クイズを編集"
              onClick={onEdit}
            >
              <IconPencil />
            </ActionIcon>
          ) : null}
          <QuizFavoriteButton qid={qid} isFavorite={isFavorite} key={qid} />
        </Group>
      </Group>
      {answerImages.length > 0 ? (
        // 画像も Overlay の内側に置き、判定まで答えと一緒に隠す。隠している間に読み込みが進む
        <ScrollArea type="auto" mt="sm" offsetScrollbars>
          <Group gap="xs" wrap="nowrap">
            {answerImages.map((image, index) => (
              <QuizImage
                key={image.imageId}
                qid={qid}
                imageId={image.imageId}
                alt={`答えの画像 ${index + 1}`}
                w={imageSize}
                h={imageSize}
                fit="contain"
                bg="gray.1"
                style={{ flexShrink: 0 }}
              />
            ))}
          </Group>
        </ScrollArea>
      ) : null}
      <Group justify="space-between" m={0} mt="sm">
        <QuizMylistButton
          qid={qid}
          registerdMylists={registeredMylist}
          key={qid}
        />
        {workbook ? <QuizWorkbookBadge workbook={workbook} /> : null}
      </Group>
      {!visible ? (
        // 答えを隠す板は、ページの背景と同じ色にして目立たせない。
        <Overlay
          backgroundOpacity={1}
          color={PAGE_BACKGROUND_COLOR}
          zIndex={100}
        />
      ) : null}
    </Box>
  );
}

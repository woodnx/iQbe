import { useIsMobile } from "@/contexts/isMobile";
import QuizFavoriteButton from "@/features/quiz/components/QuizFavoriteButton";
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
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";

type Mylist = ApiMylist;
type Workbook = ApiWorkbook;

interface Props extends BoxProps {
  qid: string;
  answer: string;
  anotherAnswer?: string;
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
  workbook,
  isFavorite = false,
  registeredMylist = [],
  visible,
  onEdit,
  ...other
}: Props) {
  const isMobile = useIsMobile();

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
      <Group justify="space-between" m={0} mt="sm">
        <QuizMylistButton
          qid={qid}
          registerdMylists={registeredMylist}
          key={qid}
        />
        {workbook ? <QuizWorkbookBadge workbook={workbook} /> : null}
      </Group>
      {!visible ? (
        // 答えを隠す板は、ページの背景（index.html の body の背景色）と同じ色にして目立たせない。
        <Overlay backgroundOpacity={1} color="#F2F3F4" zIndex={100} />
      ) : null}
    </Box>
  );
}

import {
  ActionIcon,
  Box,
  Button,
  FileButton,
  Group,
  Text,
} from "@mantine/core";
import { IconPhotoPlus, IconX } from "@tabler/icons-react";
import { type ReactNode, useRef } from "react";
import {
  MAX_ANSWER_IMAGES,
  QUIZ_IMAGE_ACCEPT,
  QUIZ_IMAGE_THUMBNAIL_SIZE,
} from "../quizImages";

const SIZE = QUIZ_IMAGE_THUMBNAIL_SIZE;

interface Props {
  /**
   * 並べる画像。保存済みの画像（編集）と、まだ送っていないファイル（新規作成）の
   * どちらにも使えるよう、サムネイルは呼び出す側が作る。
   */
  items: { id: string; thumbnail: ReactNode }[];
  /** 追加・削除の通信中。二重に操作させない。 */
  busy?: boolean;
  disabled?: boolean;
  onAdd: (files: File[]) => void;
  onDelete: (id: string) => void;
  /** 欄の下の説明。保存のタイミングが画面ごとに違うため、呼び出す側が書く。 */
  description: string;
}

/** 答えの画像を並べ、追加・削除の操作を受け付ける。 */
export function QuizAnswerImagesEditor({
  items,
  busy = false,
  disabled = false,
  onAdd,
  onDelete,
  description,
}: Props) {
  // 同じファイルを続けて選んでも onChange が呼ばれるよう、選択のたびに入力を空にする
  const resetRef = useRef<() => void>(null);

  return (
    <Box mb="sm">
      <Text size="sm" fw={500}>
        答えの画像
      </Text>
      <Text size="xs" c="dimmed" mb={4}>
        {MAX_ANSWER_IMAGES} 枚まで。{description}
      </Text>
      <Group gap="xs">
        {items.map((item, index) => (
          <Box key={item.id} pos="relative">
            {item.thumbnail}
            {!disabled && (
              <ActionIcon
                pos="absolute"
                top={4}
                right={4}
                size="sm"
                radius="xl"
                color="dark"
                variant="filled"
                aria-label={`答えの画像 ${index + 1} を削除`}
                disabled={busy}
                onClick={() => onDelete(item.id)}
              >
                <IconX size={14} />
              </ActionIcon>
            )}
          </Box>
        ))}
        {!disabled && items.length < MAX_ANSWER_IMAGES && (
          <FileButton
            resetRef={resetRef}
            accept={QUIZ_IMAGE_ACCEPT}
            multiple
            onChange={(files) => {
              resetRef.current?.();
              if (files.length > 0) onAdd(files);
            }}
          >
            {(props) => (
              <Button
                {...props}
                variant="default"
                w={SIZE}
                h={SIZE}
                loading={busy}
                aria-label="答えの画像を追加"
              >
                <IconPhotoPlus />
              </Button>
            )}
          </FileButton>
        )}
      </Group>
    </Box>
  );
}

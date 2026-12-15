import type { Quiz as ApiQuiz } from "@/utils/api-types";
import { ActionIcon, Menu, rem, ScrollArea } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
  isOwnQuiz,
  openQuizEditModal,
} from "@/features/quiz/openQuizEditModal";
import {
  IconDots,
  IconInfoCircle,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";

type Quiz = ApiQuiz;

interface Props {
  quiz: Quiz;
}

export default function ({ quiz }: Props) {
  const { qid } = quiz;
  const isCreated = isOwnQuiz(quiz);

  return (
    <Menu withinPortal position="bottom-end">
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray">
          <IconDots />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={
            <IconInfoCircle style={{ width: rem(14), height: rem(14) }} />
          }
          onClick={() =>
            modals.openContextModal({
              modal: "quizDetailes",
              title: "クイズの詳細",
              innerProps: {
                quiz,
              },
              size: "xl",
              zIndex: 200,
              scrollAreaComponent: ScrollArea.Autosize,
            })
          }
        >
          詳細を表示
        </Menu.Item>
        {isCreated && (
          <Menu.Item
            leftSection={
              <IconPencil style={{ width: rem(14), height: rem(14) }} />
            }
            onClick={() => openQuizEditModal(quiz)}
          >
            編集
          </Menu.Item>
        )}
        {isCreated && (
          <Menu.Item
            leftSection={
              <IconTrash style={{ width: rem(14), height: rem(14) }} />
            }
            onClick={() =>
              modals.openContextModal({
                modal: "quizDelete",
                title: "クイズを削除",
                innerProps: {
                  qid,
                },
                size: "md",
                zIndex: 200,
              })
            }
          >
            削除
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

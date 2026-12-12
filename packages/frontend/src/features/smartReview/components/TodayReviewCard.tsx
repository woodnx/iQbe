import type { TodayReview } from "@/utils/api-types";
import {
  Badge,
  Button,
  Card,
  Center,
  Divider,
  Group,
  Loader,
  RingProgress,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { IconCheck, IconChevronRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  getCurrentSmartReview,
  SMART_REVIEW_CURRENT_QUERY_KEY,
} from "../loadSmartReview";

interface SummaryProps {
  today: TodayReview;
  onStart: () => void;
}

const STATUS_BADGES: Record<
  TodayReview["status"],
  { label: string; color: string }
> = {
  IN_PROGRESS: { label: "進行中", color: "blue" },
  COMPLETED: { label: "完了", color: "teal" },
  NONE: { label: "対象なし", color: "gray" },
};

/** 対象の数に対する割合（%）。対象が 0 件なら 0。 */
const percentOf = (count: number, total: number) =>
  total === 0 ? 0 : (count / total) * 100;

/**
 * 今日の復習の進み具合を円で示す。
 * 青は片付いた問題、オレンジはあとから増えた問題（残りの一部）。
 */
function TodayReviewRing({ today }: { today: TodayReview }) {
  const { status, resolvedCount, targetCount, addedCount } = today;

  if (status === "COMPLETED") {
    return (
      <RingProgress
        size={132}
        thickness={12}
        roundCaps
        sections={[{ value: 100, color: "teal" }]}
        label={
          <Center>
            <ThemeIcon color="teal" variant="light" radius="xl" size={56}>
              <IconCheck size={32} />
            </ThemeIcon>
          </Center>
        }
      />
    );
  }

  const resolvedPercent = percentOf(resolvedCount, targetCount);
  return (
    <RingProgress
      size={132}
      thickness={12}
      roundCaps
      sections={[
        { value: resolvedPercent, color: "blue" },
        { value: percentOf(addedCount, targetCount), color: "orange" },
      ]}
      label={
        <Stack gap={0} align="center">
          <Text fz={22} fw={700} lh={1.1}>
            {`${Math.round(resolvedPercent)}%`}
          </Text>
          <Text fz="xs" c="dimmed">
            {`${resolvedCount} / ${targetCount} 問`}
          </Text>
        </Stack>
      }
    />
  );
}

/** today.status ごとの、今日の復習の進み具合と入口。 */
export function TodayReviewSummary({ today, onStart }: SummaryProps) {
  const detail =
    today.status === "NONE" ? (
      <>
        <Text fw={700}>今日の復習対象はありません</Text>
      </>
    ) : today.status === "COMPLETED" ? (
      <>
        <Text fw={700}>今日の復習完了</Text>
        <Text fz="sm" c="dimmed">
          {`${today.resolvedCount} / ${today.targetCount} 問をすべて片付けました。`}
        </Text>
      </>
    ) : (
      <>
        <Text fz={26} fw={700} lh={1.2}>
          {`残り ${today.remainingCount} 問`}
        </Text>
        <Text fz="sm" c="dimmed">
          {`${today.resolvedCount} / ${today.targetCount} 問 片付きました`}
        </Text>
      </>
    );

  return (
    <Stack gap="md">
      <Group wrap="nowrap" gap="lg">
        <TodayReviewRing today={today} />
        <Stack gap={4} align="flex-start">
          {detail}
        </Stack>
      </Group>
      {today.status === "IN_PROGRESS" ? (
        <Button
          size="md"
          radius="md"
          onClick={onStart}
          rightSection={<IconChevronRight size={18} />}
        >
          {today.resolvedCount === 0 ? "始める" : "続ける"}
        </Button>
      ) : (
        <Button size="md" radius="md" disabled>
          {today.status === "COMPLETED" ? "完了しました" : "始める"}
        </Button>
      )}
    </Stack>
  );
}

/**
 * ホームの「今日の復習」。読み取り専用の取得 API だけを呼ぶ。
 * 開始 API は /smart-review を開いたときに呼ぶので、カードを表示しただけでは ReviewSession を作らない。
 */
export default function TodayReviewCard() {
  const navigate = useNavigate();
  const { data, isError } = useQuery({
    queryKey: SMART_REVIEW_CURRENT_QUERY_KEY,
    queryFn: ({ signal }) => getCurrentSmartReview(signal),
  });
  const badge = data ? STATUS_BADGES[data.today.status] : null;

  return (
    // PC 表示で隣のカードと高さを揃えるため、列いっぱいに広げ、中身を縦の中央に置く。
    <Card radius="lg" h="100%">
      <Group justify="space-between">
        <Title size="h2">今日の復習</Title>
        {badge && (
          <Badge color={badge.color} variant="light">
            {badge.label}
          </Badge>
        )}
      </Group>
      <Divider my="sm" />
      <Stack flex={1} justify="center">
        {data ? (
          <TodayReviewSummary
            today={data.today}
            onStart={() => navigate({ to: "/smart-review" })}
          />
        ) : isError ? (
          <Text c="dimmed">今日の復習を読み込めませんでした</Text>
        ) : (
          <Center py="md">
            <Loader />
          </Center>
        )}
      </Stack>
    </Card>
  );
}

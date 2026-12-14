import type { TodayReview } from "@/utils/api-types";
import {
  Badge,
  Button,
  Card,
  Center,
  Divider,
  Group,
  Loader,
  Progress,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  getCurrentSmartReview,
  SMART_REVIEW_CURRENT_QUERY_KEY,
} from "../loadSmartReview";

interface SummaryProps {
  today: TodayReview;
  /** 今日の ReviewSession で、解き直しの時刻を待っている問題の数。 */
  retryWaitingCount?: number;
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

/** 棒の下の左側に出す、状態ごとのいちばん大事な一言。 */
function Headline({ today }: { today: TodayReview }) {
  if (today.status === "COMPLETED") {
    return <Text fw={600}>おつかれさまでした</Text>;
  }
  if (today.status === "NONE") {
    return (
      <Text fz="sm" c="dimmed">
        解いた問題が復習の時期になると、ここに出ます
      </Text>
    );
  }
  return (
    <Text fz={26} fw={700} lh={1.2}>
      {`残り ${today.remainingCount} 問`}
    </Text>
  );
}

/**
 * today.status ごとの、今日の復習の進み具合と入口。
 * 進み具合は横の棒で示す。青（完了なら緑）は片付いた問題、オレンジはあとから増えた問題（残りの一部）。
 */
export function TodayReviewSummary({
  today,
  retryWaitingCount = 0,
  onStart,
}: SummaryProps) {
  const inProgress = today.status === "IN_PROGRESS";

  return (
    // ボタンをカードの一番下に固定するため、残りの高さを使い、ボタンを mt="auto" で下に寄せる。
    <Stack gap="sm" flex={1}>
      <Progress.Root size="lg" radius="xl">
        <Progress.Section
          value={percentOf(today.resolvedCount, today.targetCount)}
          color={today.status === "COMPLETED" ? "teal" : "blue"}
        />
        <Progress.Section
          value={percentOf(today.addedCount, today.targetCount)}
          color="orange"
        />
      </Progress.Root>
      <Group justify="space-between" align="baseline" gap="xs">
        <Headline today={today} />
        {today.status !== "NONE" && (
          <Text fz="sm" c="dimmed">
            {`${today.resolvedCount} / ${today.targetCount} 問`}
          </Text>
        )}
      </Group>
      {inProgress && today.addedCount > 0 && (
        // 棒のオレンジの部分と同じ色にして、どの問題が加わったかと、その理由を結び付ける。
        <Text fz="sm" fw={600} c="orange">
          {`演習で間違えた ${today.addedCount} 問`}
        </Text>
      )}
      {inProgress && retryWaitingCount > 0 && (
        // 解き直し待ちの問題も残りに含まれるので、「うち」で内訳として示す。
        <Text fz="sm" c="dimmed">
          {`うち解き直し待ち ${retryWaitingCount} 問`}
        </Text>
      )}
      {inProgress ? (
        <Button fullWidth size="md" radius="md" mt="auto" onClick={onStart}>
          {today.resolvedCount === 0 ? "始める" : "続ける"}
        </Button>
      ) : (
        // 完了と対象なしは、押せないボタンの文言で伝える。
        <Button fullWidth size="md" radius="md" mt="auto" disabled>
          {today.status === "COMPLETED"
            ? "今日の復習完了"
            : "今日の復習対象はありません"}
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
    // PC 表示で隣のカードと高さを揃えるため、列いっぱいに広げる。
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
      <Stack flex={1}>
        {data ? (
          <TodayReviewSummary
            today={data.today}
            retryWaitingCount={
              data.session?.items.filter(
                (item) => item.status === "RETRY_WAITING",
              ).length ?? 0
            }
            onStart={() => navigate({ to: "/smart-review" })}
          />
        ) : isError ? (
          <Text c="dimmed">今日の復習を読み込めませんでした</Text>
        ) : (
          <Center py="md" flex={1}>
            <Loader />
          </Center>
        )}
      </Stack>
    </Card>
  );
}

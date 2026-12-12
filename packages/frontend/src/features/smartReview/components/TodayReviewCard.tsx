import type { TodayReview } from "@/utils/api-types";
import {
  Button,
  Card,
  Center,
  Divider,
  Loader,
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
  onStart: () => void;
}

/** today.status ごとの、今日の復習の進み具合と入口。 */
export function TodayReviewSummary({ today, onStart }: SummaryProps) {
  if (today.status === "NONE") {
    return (
      <Stack gap="xs">
        <Text fz={30} fw={700}>
          0 問
        </Text>
        <Text c="dimmed">今日の復習対象はありません</Text>
        <Button disabled>始める</Button>
      </Stack>
    );
  }

  const count = (
    <Text fz={30} fw={700}>
      {`${today.resolvedCount} / ${today.targetCount} `}
      <Text span fz={15} fw={500} c="dimmed">
        問
      </Text>
    </Text>
  );

  if (today.status === "COMPLETED") {
    return (
      <Stack gap="xs">
        {count}
        <Text c="dimmed">今日の復習完了</Text>
        <Button disabled>完了しました</Button>
      </Stack>
    );
  }

  return (
    <Stack gap="xs">
      {count}
      <Text c="dimmed">{`残り ${today.remainingCount} 問`}</Text>
      {today.addedCount > 0 && (
        <Text c="dimmed" fz="sm">
          {`あとから ${today.addedCount} 問増えました`}
        </Text>
      )}
      <Button onClick={onStart}>
        {today.resolvedCount === 0 ? "始める" : "続ける"}
      </Button>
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

  return (
    <Card radius="lg">
      <Title size="h2">今日の復習</Title>
      <Divider my="sm" />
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
    </Card>
  );
}

import { PreferencesEditor } from "@/features/settings/components/SettingPreferences";
import type { TodayReview } from "@/utils/api-types";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Divider,
  Group,
  Loader,
  Modal,
  RingProgress,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconCheck, IconSettings } from "@tabler/icons-react";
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

/** 1000 問のような大きな数も読みやすいように、3 桁ごとに区切る。 */
const formatCount = (count: number) => count.toLocaleString("ja-JP");

/**
 * 進み具合の円。中心には問題数ではなく割合を出し、1000 問の日でも桁があふれないようにする。
 * 青は片付いた問題、オレンジはあとから増えた問題（残りの一部）。
 */
function TodayReviewRing({ today }: { today: TodayReview }) {
  const { status, resolvedCount, targetCount, addedCount } = today;

  if (status === "COMPLETED") {
    return (
      <RingProgress
        size={120}
        thickness={12}
        roundCaps
        sections={[{ value: 100, color: "teal" }]}
        label={
          <Center>
            <ThemeIcon color="teal" variant="light" radius="xl" size={48}>
              <IconCheck size={28} />
            </ThemeIcon>
          </Center>
        }
      />
    );
  }

  const resolvedPercent = percentOf(resolvedCount, targetCount);
  return (
    <RingProgress
      size={120}
      thickness={12}
      roundCaps
      sections={[
        { value: resolvedPercent, color: "blue" },
        { value: percentOf(addedCount, targetCount), color: "orange" },
      ]}
      label={
        // 切り捨てにして、全部片付くまでは 100% と出さない。
        <Text
          ta="center"
          fz={22}
          fw={700}
          c={status === "NONE" ? "dimmed" : undefined}
        >
          {status === "NONE" ? "—" : `${Math.floor(resolvedPercent)}%`}
        </Text>
      }
    />
  );
}

/** 円の右側の一番上に出す、状態ごとのいちばん大事な一言。 */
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
    <Title order={3} lh={1.2}>
      {`残り ${formatCount(today.remainingCount)} 問`}
    </Title>
  );
}

/**
 * today.status ごとの、今日の復習の進み具合と入口。
 * 左に割合の円、右に残りの問題数と内訳を並べる。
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
      <Group wrap="nowrap" gap="lg">
        <TodayReviewRing today={today} />
        <Stack gap={4}>
          <Headline today={today} />
          {today.status !== "NONE" && (
            <Text fz="sm" c="dimmed">
              {`${formatCount(today.resolvedCount)} / ${formatCount(today.targetCount)} 問`}
            </Text>
          )}
          {inProgress && today.addedCount > 0 && (
            // 円のオレンジの部分と同じ色にして、どの問題が加わったかと、その理由を結び付ける。
            <Text fz="sm" fw={600} c="orange">
              {`演習で間違えた ${formatCount(today.addedCount)} 問`}
            </Text>
          )}
          {inProgress && retryWaitingCount > 0 && (
            // 解き直し待ちの問題も残りに含まれるので、「うち」で内訳として示す。
            <Text fz="sm" c="dimmed">
              {`うち解き直し待ち ${formatCount(retryWaitingCount)} 問`}
            </Text>
          )}
        </Stack>
      </Group>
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
/** 今日の復習カードから変えられる設定。問題数は今日の復習では使わないので出さない。 */
const TODAY_REVIEW_PREFERENCE_KEYS = [
  "thinkingCountdownSeconds",
  "learningStepMinutes",
] as const;

export default function TodayReviewCard() {
  const navigate = useNavigate();
  const [settingOpened, setting] = useDisclosure(false);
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
        <Group gap="xs">
          {badge && (
            <Badge color={badge.color} variant="light">
              {badge.label}
            </Badge>
          )}
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label="今日の復習の設定"
            onClick={setting.open}
          >
            <IconSettings size={20} />
          </ActionIcon>
        </Group>
      </Group>
      <Modal
        opened={settingOpened}
        onClose={setting.close}
        title="今日の復習の設定"
      >
        <PreferencesEditor
          keys={TODAY_REVIEW_PREFERENCE_KEYS}
          onSaved={setting.close}
        />
      </Modal>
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

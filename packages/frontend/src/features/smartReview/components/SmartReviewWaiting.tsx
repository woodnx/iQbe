import type { TodayReview } from "@/utils/api-types";
import { Button, Card, Stack, Text, Title } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import { formatRemaining } from "../formatRemaining";

/**
 * 時間が来て取得 API を呼んでも、まだ早ければ WAITING が返る。
 * そのときに取得 API を短い間隔で呼び続けないよう、最低でもこの長さは待つ。
 */
const MIN_WAIT_MS = 1000;

interface Props {
  waitMs: number;
  today: TodayReview;
  /** 待ち時間が過ぎたら一度だけ呼ぶ。 */
  onFinish: () => void;
  onQuit: () => void;
}

/** 出せる問題が無く、間違えた問題の再表示を待っている間の表示。完了とは表示しない。 */
export default function SmartReviewWaiting({
  waitMs,
  today,
  onFinish,
  onQuit,
}: Props) {
  const [deadline] = useState(() => Date.now() + Math.max(waitMs, MIN_WAIT_MS));
  const [now, setNow] = useState(() => Date.now());
  const finished = useRef(false);
  const remaining = deadline - now;

  useEffect(() => {
    if (finished.current) return;
    const left = deadline - Date.now();
    if (left <= 0) {
      finished.current = true;
      onFinish();
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), Math.min(1000, left));
    return () => clearTimeout(timer);
  }, [deadline, now, onFinish]);

  return (
    <Card radius="lg" p="xl">
      <Stack align="center" gap="sm">
        <Title order={2}>再表示を待っています</Title>
        <Text c="dimmed">次の問題まで</Text>
        <Text fz={38} fw={700} role="timer">
          {formatRemaining(remaining)}
        </Text>
        <Text>
          {`今日の復習 ${today.resolvedCount} / ${today.targetCount} 問`}
        </Text>
        <Button variant="outline" color="dark" onClick={onQuit}>
          中断する
        </Button>
      </Stack>
    </Card>
  );
}

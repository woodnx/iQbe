import ReviewSession from "@/domains/ReviewSession/index.js";
import type { TodayReview } from "@/domains/ReviewSession/TodayReview.js";
import dayjs from "@/plugins/day.js";
import type { SmartReviewSessionDTO, TodayReviewDTO } from "@/types/dto.js";

// DATETIME(0) は小数秒を丸めて保存するため、保存前に秒へ切り捨てて読み直しと一致させる。
export const currentSecond = () => dayjs().startOf("second").toDate();

const iso = (time: Date | null) => (time === null ? null : time.toISOString());

export function toSmartReviewSessionDTO(
  session: ReviewSession,
  now: Date,
): SmartReviewSessionDTO {
  const progress = session.progress(now);
  return {
    id: String(session.id),
    studyDate: session.studyDate,
    startedAt: session.startedAt.toISOString(),
    completedAt: iso(session.completedAt),
    serverTime: now.toISOString(),
    status: progress.status,
    completedCount: progress.completedCount,
    validCount: progress.validCount,
    nextItemId: progress.nextItem ? String(progress.nextItem.id) : null,
    nextAvailableAt: iso(progress.nextAvailableAt),
    items: progress.items.map(({ item, status }) => ({
      itemId: String(item.id),
      qid: item.qid,
      position: item.position,
      dueAt: item.dueAt.toISOString(),
      status,
      exclusion: item.exclusion,
      retryDueAt: iso(item.retryDueAt),
    })),
  };
}

export function toTodayReviewDTO(
  today: TodayReview,
  studyDate: string,
): TodayReviewDTO {
  return { studyDate, ...today };
}

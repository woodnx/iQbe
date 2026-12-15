import type IReviewSessionRepository from "@/domains/ReviewSession/IReviewSessionRepository.js";
import { summarizeTodayReview } from "@/domains/ReviewSession/TodayReview.js";
import type UserQuizState from "@/domains/UserQuizState/index.js";
import type IUserQuizStateRepository from "@/domains/UserQuizState/IUserQuizStateRepository.js";
import { nextStudyDayStart, toStudyDate } from "@/plugins/day.js";
import type { TodayReviewDTO } from "@/types/dto.js";
import { toTodayReviewDTO } from "./SmartReviewMapper.js";

/**
 * 今日の復習の進捗を、今日の復習セッションの問題（A）と今の復習待ち問題（B）から求める。
 * 開始と取得で共通に使う。
 * @param due 読み取り済みの復習待ち問題。開始時の対象選びと同じ条件なので、二重に読まないよう渡せる。
 */
export async function loadTodayReview(
  repositories: {
    reviewSessionRepository: IReviewSessionRepository;
    userQuizStateRepository: IUserQuizStateRepository;
  },
  uid: string,
  now: Date,
  due?: readonly UserQuizState[],
): Promise<TodayReviewDTO> {
  const studyDate = toStudyDate(now);
  const dueStates =
    due ??
    (await repositories.userQuizStateRepository.listDueBefore(
      uid,
      nextStudyDayStart(now),
    ));
  const sessionQids =
    await repositories.reviewSessionRepository.listQidsStartedOn(
      uid,
      studyDate,
    );
  return toTodayReviewDTO(
    summarizeTodayReview(
      new Set(sessionQids),
      new Set(dueStates.map((state) => state.qid)),
    ),
    studyDate,
  );
}

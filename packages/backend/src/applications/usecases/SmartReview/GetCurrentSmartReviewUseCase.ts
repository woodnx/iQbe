import IReviewSessionRepository from "@/domains/ReviewSession/IReviewSessionRepository.js";
import IUserQuizStateRepository from "@/domains/UserQuizState/IUserQuizStateRepository.js";
import { toStudyDate } from "@/plugins/day.js";
import { Result } from "@/shared/Result.js";
import type { SmartReviewDTO } from "@/types/dto.js";
import { loadTodayReview } from "./loadTodayReview.js";
import { currentSecond, toSmartReviewSessionDTO } from "./SmartReviewMapper.js";

/** 進行中の復習セッションが無いのは通常の状態なので、失敗ではなく session を null にする。 */
export type GetCurrentSmartReviewResult = Result<SmartReviewDTO>;

export default class GetCurrentSmartReviewUseCase {
  constructor(
    private reviewSessionRepository: IReviewSessionRepository,
    private userQuizStateRepository: IUserQuizStateRepository,
  ) {}

  /**
   * 読み取り専用。今日の進行中の復習セッションと、今日の復習の進捗を返す。
   * 前日以前に開始した復習セッションは閉じずに（書き込まずに）無いものとして扱い、次の開始で閉じる。
   */
  async execute(uid: string): Promise<GetCurrentSmartReviewResult> {
    const now = currentSecond();
    const active = await this.reviewSessionRepository.findActiveByUid(uid);
    const session =
      active && !active.isStartedBefore(toStudyDate(now)) ? active : null;
    return Result.success({
      session: session ? toSmartReviewSessionDTO(session, now) : null,
      today: await loadTodayReview(this.repositories(), uid, now),
    });
  }

  private repositories() {
    return {
      reviewSessionRepository: this.reviewSessionRepository,
      userQuizStateRepository: this.userQuizStateRepository,
    };
  }
}

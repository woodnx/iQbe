import { MockTransactionManager } from "@/applications/shared/MockTransactionManager";
import UserQuizState from "@/domains/UserQuizState";
import { InMemoryReviewSessionInfra } from "@/interfaces/infra/InMemory/ReviewSessionInfra";
import { InMemoryUserQuizStateInfra } from "@/interfaces/infra/InMemory/UserQuizStateInfra";
import GetCurrentSmartReviewUseCase from "./GetCurrentSmartReviewUseCase";
import { StartSmartReviewUseCase } from "./StartSmartReviewUseCase";

export const UID = "owner";
export const OTHER = "other";

export const jst = (dateTime: string) => new Date(`${dateTime}+09:00`);
// 日本時間 2026-11-28 08:00
export const MORNING = jst("2026-11-28T08:00:00");

export const setNow = (instant: Date) => vi.setSystemTime(instant);

export function setUp() {
  const states = new InMemoryUserQuizStateInfra();
  const sessions = new InMemoryReviewSessionInfra(states);
  const startSmartReviewUseCase = new StartSmartReviewUseCase(
    new MockTransactionManager(),
    sessions,
    states,
  );
  const getCurrentSmartReviewUseCase = new GetCurrentSmartReviewUseCase(
    sessions,
    states,
  );

  /** 解答済みの問題。nextReviewAt が null なら未学習。 */
  const addState = (qid: string, nextReviewAt: Date | null, uid = UID) => {
    const lastReviewedAt =
      nextReviewAt === null ? null : jst("2026-11-20T08:00:00");
    states.DB.set(
      JSON.stringify([uid, qid]),
      new UserQuizState(
        uid,
        qid,
        "REVIEWING",
        nextReviewAt === null ? 0 : 1,
        0,
        1,
        lastReviewedAt,
        nextReviewAt,
      ),
    );
  };
  return {
    startSmartReviewUseCase,
    getCurrentSmartReviewUseCase,
    states,
    sessions,
    addState,
  };
}

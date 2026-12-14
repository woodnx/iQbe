import LearningStepMinutes from "@/domains/UserPreference/LearningStepMinutes.js";
import UserQuizState from "@/domains/UserQuizState/index.js";
import ReviewScheduler from "@/domains/UserQuizState/ReviewScheduler.js";
import FsrsReviewAlgorithm from "../infra/fsrs/FsrsReviewAlgorithm.js";
import { createReviewService } from "./createReviewService.js";

const MINUTE = 60 * 1000;
const ONE_MINUTE = new LearningStepMinutes(1);
const DAY = 24 * 60 * MINUTE;
const start = new Date("2026-11-16T03:00:00Z");
const at = (milliseconds: number) => new Date(start.getTime() + milliseconds);
const unlearned = () => UserQuizState.create("owner", "q1");
const dueOf = (state: UserQuizState) => {
  if (state.nextReviewAt === null) throw new Error("No review due date");
  return state.nextReviewAt;
};

describe("createReviewService（実際の FSRS）", () => {
  const service = createReviewService();

  it("未学習の問題に不正解すると、1 分後が期限の再学習になる", () => {
    const next = service.scheduleReview(unlearned(), 0, start, ONE_MINUTE);
    expect(next.needsRelearning).toBe(true);
    expect(next.state).toBe("LEARNING");
    expect(next.nextReviewAt).toEqual(at(MINUTE));
  });

  it("不正解の 1 分後に正解すると、1 日以上先が期限の長期復習へ進む", () => {
    const wrong = service.scheduleReview(unlearned(), 0, start, ONE_MINUTE);
    const correct = service.scheduleReview(wrong, 1, at(MINUTE), ONE_MINUTE);
    expect(correct.needsRelearning).toBe(false);
    expect(correct.state).toBe("REVIEWING");
    expect(dueOf(correct).getTime()).toBeGreaterThanOrEqual(
      at(MINUTE + DAY).getTime(),
    );
  });

  it("スルーも不正解と同じく再学習になる", () => {
    const through = service.scheduleReview(unlearned(), 2, start, ONE_MINUTE);
    const wrong = service.scheduleReview(unlearned(), 0, start, ONE_MINUTE);
    expect(through.needsRelearning).toBe(true);
    expect(through.state).toBe("LEARNING");
    expect(through.nextReviewAt).toEqual(wrong.nextReviewAt);
  });

  it("初回の正解は長期復習へ進む", () => {
    const correct = service.scheduleReview(unlearned(), 1, start, ONE_MINUTE);
    expect(correct.needsRelearning).toBe(false);
    expect(correct.state).not.toBe("LEARNING");
  });

  it("期限前に正解しても、解答数と期限が更新される", () => {
    const first = service.scheduleReview(unlearned(), 1, start, ONE_MINUTE);
    const early = service.scheduleReview(first, 1, at(MINUTE), ONE_MINUTE);
    expect(dueOf(first).getTime()).toBeGreaterThan(at(MINUTE).getTime());
    expect(early.reviewCount).toBe(first.reviewCount + 1);
    expect(early.nextReviewAt).not.toEqual(first.nextReviewAt);
  });

  it("同じ秒の 2 回目の解答も処理できる", () => {
    const first = service.scheduleReview(unlearned(), 0, start, ONE_MINUTE);
    const second = service.scheduleReview(first, 1, start, ONE_MINUTE);
    expect(second.reviewCount).toBe(2);
    expect(second.lastReviewedAt).toEqual(start);
  });

  it("ミリ秒付きの時刻は秒に切り捨てて記録する", () => {
    const next = service.scheduleReview(unlearned(), 1, at(1234), ONE_MINUTE);
    expect(next.lastReviewedAt).toEqual(at(1000));
  });

  it("定着と判定された状態も、200 日後に評価すると定着でなくなる", () => {
    let state = service.scheduleReview(unlearned(), 1, start, ONE_MINUTE);
    let reviewedAt = start;
    for (let count = 0; count < 20; count += 1) {
      if (service.estimateRetention(state, reviewedAt).isRetained) break;
      reviewedAt = dueOf(state);
      state = service.scheduleReview(state, 1, reviewedAt, ONE_MINUTE);
    }
    expect(service.estimateRetention(state, reviewedAt).isRetained).toBe(true);
    expect(
      service.estimateRetention(
        state,
        new Date(reviewedAt.getTime() + 200 * DAY),
      ).isRetained,
    ).toBe(false);
  });

  it("1 件ずつ適用した結果と、履歴の再生結果が一致する", () => {
    const reviews = [
      { judgement: 0, practicedAt: start, learningStepMinutes: null },
      { judgement: 1, practicedAt: at(MINUTE), learningStepMinutes: null },
      { judgement: 2, practicedAt: at(MINUTE), learningStepMinutes: null },
      { judgement: 1, practicedAt: at(3 * DAY), learningStepMinutes: null },
    ];
    const applied = reviews.reduce(
      (state, review) =>
        service.scheduleReview(
          state,
          review.judgement as 0 | 1 | 2,
          review.practicedAt,
          ONE_MINUTE,
        ),
      unlearned(),
    );
    const replayed = new ReviewScheduler(
      new FsrsReviewAlgorithm(),
    ).replayReviews("owner", "q1", reviews);
    expect(replayed).toEqual(applied);
  });

  it("入力の状態オブジェクトを変更しない", () => {
    const previous = service.scheduleReview(unlearned(), 0, start, ONE_MINUTE);
    const before = {
      reviewCount: previous.reviewCount,
      nextReviewAt: dueOf(previous).getTime(),
      memory: previous.memory,
    };
    service.scheduleReview(previous, 1, at(MINUTE), ONE_MINUTE);
    expect({
      reviewCount: previous.reviewCount,
      nextReviewAt: dueOf(previous).getTime(),
      memory: previous.memory,
    }).toEqual(before);
  });

  describe("学習ステップの分数（個人設定）", () => {
    const TEN_MINUTES = new LearningStepMinutes(10);

    it("10 分にすると、未学習の問題に不正解した期限は 10 分後になる", () => {
      const next = service.scheduleReview(unlearned(), 0, start, TEN_MINUTES);
      expect(next.state).toBe("LEARNING");
      expect(next.nextReviewAt).toEqual(at(10 * MINUTE));
    });

    it("10 分にすると、長期復習中の問題に不正解した期限は 10 分後になり、そこで正解すれば長期復習へ戻る", () => {
      const learned = service.scheduleReview(
        service.scheduleReview(unlearned(), 0, start, TEN_MINUTES),
        1,
        at(10 * MINUTE),
        TEN_MINUTES,
      );
      expect(learned.needsRelearning).toBe(false);

      const forgotAt = at(5 * DAY);
      const forgot = service.scheduleReview(learned, 0, forgotAt, TEN_MINUTES);
      expect(forgot.needsRelearning).toBe(true);
      expect(forgot.nextReviewAt).toEqual(
        new Date(forgotAt.getTime() + 10 * MINUTE),
      );

      const relearned = service.scheduleReview(
        forgot,
        1,
        new Date(forgotAt.getTime() + 10 * MINUTE),
        TEN_MINUTES,
      );
      expect(relearned.needsRelearning).toBe(false);
      expect(relearned.state).toBe("REVIEWING");
    });

    it("分数を変える前と後の解答が混ざっていても、再生結果は 1 件ずつ適用した結果と一致する", () => {
      const reviews = [
        { judgement: 0, practicedAt: start, learningStepMinutes: null },
        { judgement: 1, practicedAt: at(MINUTE), learningStepMinutes: null },
        { judgement: 0, practicedAt: at(3 * DAY), learningStepMinutes: 10 },
        {
          judgement: 2,
          practicedAt: at(3 * DAY + 10 * MINUTE),
          learningStepMinutes: 30,
        },
        {
          judgement: 1,
          practicedAt: at(3 * DAY + 40 * MINUTE),
          learningStepMinutes: 30,
        },
      ];
      const applied = reviews.reduce(
        (state, review) =>
          service.scheduleReview(
            state,
            review.judgement as 0 | 1 | 2,
            review.practicedAt,
            new LearningStepMinutes(review.learningStepMinutes ?? 1),
          ),
        unlearned(),
      );
      const replayed = new ReviewScheduler(
        new FsrsReviewAlgorithm(),
      ).replayReviews("owner", "q1", reviews);

      expect(replayed).toEqual(applied);
      // 途中までを再生すると、今の設定（30 分）ではなく、記録された 10 分で期限が決まる。
      const replayedUntilWrong = new ReviewScheduler(
        new FsrsReviewAlgorithm(),
      ).replayReviews("owner", "q1", reviews.slice(0, 3));
      expect(replayedUntilWrong.nextReviewAt).toEqual(
        at(3 * DAY + 10 * MINUTE),
      );
    });
  });
});

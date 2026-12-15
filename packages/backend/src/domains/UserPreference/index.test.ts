import UserPreference from "./index.js";
import LearningStepMinutes from "./LearningStepMinutes.js";
import PracticeQuizCount from "./PracticeQuizCount.js";
import ThinkingCountdownSeconds from "./ThinkingCountdownSeconds.js";

describe("UserPreference の ValueObject", () => {
  it.each([
    [ThinkingCountdownSeconds, 1, 10, 5],
    [PracticeQuizCount, 1, 100, 100],
    [LearningStepMinutes, 1, 60, 1],
  ] as const)(
    "%o は %i〜%i の整数だけを受け付け、既定値は %i",
    (ValueObjectClass, min, max, defaultValue) => {
      expect(ValueObjectClass.DEFAULT).toBe(defaultValue);
      expect(new ValueObjectClass(min).value).toBe(min);
      expect(new ValueObjectClass(max).value).toBe(max);
      expect(() => new ValueObjectClass(min - 1)).toThrow(RangeError);
      expect(() => new ValueObjectClass(max + 1)).toThrow(RangeError);
      expect(() => new ValueObjectClass(min + 0.5)).toThrow(RangeError);
    },
  );

  it("同じ値なら等しい", () => {
    expect(new PracticeQuizCount(20).equals(new PracticeQuizCount(20))).toBe(
      true,
    );
    expect(new PracticeQuizCount(20).equals(new PracticeQuizCount(30))).toBe(
      false,
    );
  });
});

describe("UserPreference", () => {
  it("既定値は設定を導入する前の固定値（5 秒・100 問・1 分）", () => {
    expect(UserPreference.default("u").values).toEqual({
      thinkingCountdownSeconds: 5,
      practiceQuizCount: 100,
      learningStepMinutes: 1,
    });
  });

  it("指定した項目だけを変え、元のインスタンスは変えない", () => {
    const original = UserPreference.default("u");
    const changed = original.change({ thinkingCountdownSeconds: 7 });

    expect(changed.values).toEqual({
      thinkingCountdownSeconds: 7,
      practiceQuizCount: 100,
      learningStepMinutes: 1,
    });
    expect(changed.uid).toBe("u");
    expect(original.thinkingCountdownSeconds.value).toBe(5);
  });

  it("範囲外の値には変えられない", () => {
    expect(() =>
      UserPreference.default("u").change({ learningStepMinutes: 61 }),
    ).toThrow(RangeError);
  });

  it("範囲外の保存済みの値からは作らない", () => {
    expect(() =>
      UserPreference.restore("u", {
        thinkingCountdownSeconds: 0,
        practiceQuizCount: 100,
        learningStepMinutes: 1,
      }),
    ).toThrow(RangeError);
  });
});

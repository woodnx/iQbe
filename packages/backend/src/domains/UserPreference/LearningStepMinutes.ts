import { z } from "zod";
import ValueObject from "../shared/ValueObject.js";

/** 間違えた問題を再び出すまでの分数（FSRS の学習ステップ）。 */
export default class LearningStepMinutes extends ValueObject<
  number,
  "LearningStepMinutes"
> {
  /** 設定を導入する前に固定で使っていた値。 */
  static readonly DEFAULT = 1;
  static readonly MIN = 1;
  static readonly MAX = 60;
  static readonly schema = z
    .number()
    .int()
    .min(LearningStepMinutes.MIN)
    .max(LearningStepMinutes.MAX);

  constructor(value: number) {
    super(value);
    // 基底クラスは validate を呼ばないので、ここで呼ぶ。
    this.validate(value);
  }

  protected validate(value: number): void {
    if (!LearningStepMinutes.schema.safeParse(value).success) {
      throw new RangeError(
        `Learning step minutes must be an integer from ${LearningStepMinutes.MIN} to ${LearningStepMinutes.MAX}`,
      );
    }
  }
}

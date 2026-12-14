import { z } from "zod";
import ValueObject from "../shared/ValueObject.js";

/** 1 回の演習で出題する問題数。 */
export default class PracticeQuizCount extends ValueObject<
  number,
  "PracticeQuizCount"
> {
  /** 設定を導入する前に固定で使っていた値。 */
  static readonly DEFAULT = 100;
  /** 上限は GET /api/quizzes の maxView の上限に合わせる。 */
  static readonly schema = z.number().int().min(1).max(100);

  constructor(value: number) {
    super(value);
    // 基底クラスは validate を呼ばないので、ここで呼ぶ。
    this.validate(value);
  }

  protected validate(value: number): void {
    if (!PracticeQuizCount.schema.safeParse(value).success) {
      throw new RangeError(
        "Practice quiz count must be an integer from 1 to 100",
      );
    }
  }
}

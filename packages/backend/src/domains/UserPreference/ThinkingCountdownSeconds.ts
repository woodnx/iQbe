import { z } from "zod";
import ValueObject from "../shared/ValueObject.js";

/** Thinking（押してから答えるまで）のカウントダウン秒数。 */
export default class ThinkingCountdownSeconds extends ValueObject<
  number,
  "ThinkingCountdownSeconds"
> {
  /** 設定を導入する前に固定で使っていた値。 */
  static readonly DEFAULT = 5;
  static readonly MIN = 1;
  static readonly MAX = 10;
  static readonly schema = z
    .number()
    .int()
    .min(ThinkingCountdownSeconds.MIN)
    .max(ThinkingCountdownSeconds.MAX);

  constructor(value: number) {
    super(value);
    // 基底クラスは validate を呼ばないので、ここで呼ぶ。
    this.validate(value);
  }

  protected validate(value: number): void {
    if (!ThinkingCountdownSeconds.schema.safeParse(value).success) {
      throw new RangeError(
        `Thinking countdown seconds must be an integer from ${ThinkingCountdownSeconds.MIN} to ${ThinkingCountdownSeconds.MAX}`,
      );
    }
  }
}

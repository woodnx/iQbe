import { z } from "zod";
import ValueObject from "../shared/ValueObject.js";

/** Thinking（押してから答えるまで）のカウントダウン秒数。 */
export default class ThinkingCountdownSeconds extends ValueObject<
  number,
  "ThinkingCountdownSeconds"
> {
  /** 設定を導入する前に固定で使っていた値。 */
  static readonly DEFAULT = 5;
  static readonly schema = z.number().int().min(1).max(10);

  constructor(value: number) {
    super(value);
    // 基底クラスは validate を呼ばないので、ここで呼ぶ。
    this.validate(value);
  }

  protected validate(value: number): void {
    if (!ThinkingCountdownSeconds.schema.safeParse(value).success) {
      throw new RangeError(
        "Thinking countdown seconds must be an integer from 1 to 10",
      );
    }
  }
}

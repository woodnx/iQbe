import type QuizImage from "./index.js";
import type { QuizImageRole } from "./index.js";

/** 画像の情報（DB 側）。ファイル本体は IQuizImageStorage が扱う。 */
export default interface IQuizImageRepository {
  /** クイズの画像を表示順に返す。 */
  findByQid(qid: string, role: QuizImageRole): Promise<QuizImage[]>;
  /** 指定したクイズに属する画像。別のクイズの画像 ID なら null。 */
  findByImageId(qid: string, imageId: string): Promise<QuizImage | null>;
  /**
   * トランザクションの終わりまで、同じクイズへの画像の追加を待たせる。
   * 同時に追加されたときに上限枚数を超えたり、表示順が重なったりするのを防ぐ。
   */
  lockQuiz(qid: string): Promise<void>;
  save(image: QuizImage): Promise<void>;
  delete(image: QuizImage): Promise<void>;
}

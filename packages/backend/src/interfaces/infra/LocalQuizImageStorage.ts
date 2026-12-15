import fs from "node:fs/promises";
import path from "node:path";
import type IQuizImageStorage from "@/domains/QuizImage/IQuizImageStorage.js";

/**
 * 画像を置くディレクトリ。public/ 以下は認証なしで配信されるため、その外に置く。
 * Docker ではこのディレクトリをボリュームにしないと、コンテナの作り直しで画像が消える。
 */
export const quizImageDirectory = () =>
  process.env.QUIZ_IMAGE_DIR || path.join(process.cwd(), "storage/quiz-images");

const isMissing = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "ENOENT";

/** サーバーのディスクに画像を保存する。 */
export default class LocalQuizImageStorage implements IQuizImageStorage {
  constructor(private directory: string) {}

  // ファイル名はサーバーが生成したものだけだが、ディレクトリの外を指せないよう念のため確かめる。
  private resolve(fileName: string): string {
    if (!/^[\w-]+\.[a-z]+$/.test(fileName))
      throw new Error(`Invalid quiz image file name: ${fileName}`);
    return path.join(this.directory, fileName);
  }

  async save(fileName: string, bytes: Uint8Array): Promise<void> {
    const file = this.resolve(fileName);
    await fs.mkdir(this.directory, { recursive: true });
    // 既存のファイルを上書きしない（UUID が重なることは事実上ないが、念のため）。
    await fs.writeFile(file, bytes, { flag: "wx" });
  }

  async read(fileName: string): Promise<Uint8Array | null> {
    try {
      return await fs.readFile(this.resolve(fileName));
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  }

  async delete(fileName: string): Promise<void> {
    try {
      await fs.unlink(this.resolve(fileName));
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
}

import type { Quiz } from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";

type AnswerImage = NonNullable<Quiz["answerImages"]>[number];

// バックエンド（domains/QuizImage）と同じ上限。最終的な判定はサーバーが行い、
// ここでは送る前に分かりやすいメッセージを出すためだけに使う。
export const MAX_ANSWER_IMAGES = 4;
export const MAX_QUIZ_IMAGE_BYTES = 4 * 1024 * 1024;
export const QUIZ_IMAGE_ACCEPT = "image/png,image/jpeg,image/gif,image/webp";
/** 画像欄のサムネイルの一辺（px）。サムネイルを作る側もこの大きさにそろえる。 */
export const QUIZ_IMAGE_THUMBNAIL_SIZE = 96;

/**
 * 画像のキャッシュのキー。["get", "/quizzes"] で始めないこと。編集モーダルなどが
 * そのキーで始まるキャッシュをクイズの配列として書き換えるため、Blob が壊れる。
 */
export const quizImageQueryKey = (imageId: string) =>
  ["quiz-image", imageId] as const;

/**
 * 画像を認証付きで取得する。<img src> では Authorization ヘッダーを付けられないため、
 * fetch で Blob として受け取る。
 */
export async function fetchQuizImage(
  qid: string,
  imageId: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await rpc.api.quizzes[":qid"].images[":imageId"].$get(
    { param: { qid, imageId } },
    { init: { signal } },
  );
  // 失敗時は readResponse が ApiClientError を投げる
  if (!response.ok) await readResponse(response);
  return response.blob();
}

/**
 * Blob から表示用の URL を作って onUrl に渡し、解放する関数を返す。useEffect から呼び、
 * 返した関数を後片付けに使う。解放しないと、画面を離れても Blob がメモリに残る。
 */
export function bindObjectUrl(
  blob: Blob,
  onUrl: (url: string | undefined) => void,
): () => void {
  const url = URL.createObjectURL(blob);
  onUrl(url);
  return () => {
    URL.revokeObjectURL(url);
    onUrl(undefined);
  };
}

/** 選んだファイルを送る前に確かめる。問題なければ null、あれば表示するメッセージ。 */
export function checkQuizImageFile(
  file: Pick<File, "type" | "size">,
  currentCount: number,
): string | null {
  if (currentCount >= MAX_ANSWER_IMAGES)
    return `画像は ${MAX_ANSWER_IMAGES} 枚まで追加できます`;
  if (!QUIZ_IMAGE_ACCEPT.split(",").includes(file.type))
    return "PNG・JPEG・GIF・WebP の画像を選んでください";
  if (file.size > MAX_QUIZ_IMAGE_BYTES) return "画像は 4 MB 以下にしてください";
  return null;
}

/**
 * 新規作成の画面で、選んだファイルのうち手元に置いておけるものを選び出す。
 * 送るのはクイズを作った後なので、ここでは上限・形式・サイズだけを確かめる。
 */
export function acceptQuizImageFiles(
  files: File[],
  currentCount: number,
): { accepted: File[]; problems: string[] } {
  const accepted: File[] = [];
  const problems: string[] = [];
  for (const file of files) {
    const problem = checkQuizImageFile(file, currentCount + accepted.length);
    if (!problem) accepted.push(file);
    // 上限の案内は 1 回だけ出す
    else if (!problems.includes(problem)) problems.push(problem);
  }
  return { accepted, problems };
}

/**
 * 選んだファイルを 1 枚ずつ順に送る。同時に送らないのは、表示順を選んだ順にそろえ、
 * 上限に達したら残りを送らずに止めるため。
 */
export async function uploadAnswerImages(
  files: File[],
  currentCount: number,
  handlers: {
    upload: (file: File) => Promise<AnswerImage>;
    onAdded: (image: AnswerImage) => void;
    onProblem: (message: string) => void;
  },
): Promise<void> {
  let count = currentCount;
  for (const file of files) {
    const problem = checkQuizImageFile(file, count);
    if (problem) {
      handlers.onProblem(problem);
      // 上限に達したら、残りのファイルも追加できない
      if (count >= MAX_ANSWER_IMAGES) return;
      continue;
    }
    try {
      handlers.onAdded(await handlers.upload(file));
      count++;
    } catch {
      handlers.onProblem(`${file.name} を追加できませんでした`);
    }
  }
}

/** クイズ一覧のキャッシュで、1 問の答えの画像を書き換える。 */
export function updateAnswerImages(
  quizzes: Quiz[] | undefined,
  qid: string,
  update: (images: AnswerImage[]) => AnswerImage[],
): Quiz[] | undefined {
  return quizzes?.map((quiz) =>
    quiz.qid === qid
      ? { ...quiz, answerImages: update(quiz.answerImages ?? []) }
      : quiz,
  );
}

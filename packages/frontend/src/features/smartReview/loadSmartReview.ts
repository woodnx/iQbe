import type { Quiz, SmartReview, TodayReview } from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";
import type { ClientResponse } from "hono/client";
import {
  decideSmartReviewView,
  type SmartReviewView,
} from "./decideSmartReviewView";

/** ホームのカードが読む、今日の復習の進捗。 */
export const SMART_REVIEW_CURRENT_QUERY_KEY = [
  "get",
  "/smart-reviews/current",
] as const;

/** 画面に出す 1 つの状態。QUIZ のときは問題文（quiz）も読み終えている。 */
export type SmartReviewStep = {
  today: TodayReview;
  view:
    | Exclude<SmartReviewView, { kind: "QUIZ" | "RESTART" }>
    | (Extract<SmartReviewView, { kind: "QUIZ" }> & { quiz: Quiz });
};

// readResponse は 2xx 以外で例外を投げるので、返るのは 200 の応答だけ。
const readSmartReview = (response: ClientResponse<unknown, number, string>) =>
  readResponse(response) as Promise<SmartReview>;

/** 開始 API。今日の ReviewSession が無ければ作り、あればそれを返す。 */
const startSmartReview = (): Promise<SmartReview> =>
  rpc.api["smart-reviews"].$post().then(readSmartReview);

/** 取得 API。読み取り専用で、ReviewSession を作らない。 */
export const getCurrentSmartReview = (
  signal?: AbortSignal,
): Promise<SmartReview> =>
  rpc.api["smart-reviews"].current
    .$get(undefined, { init: { signal } })
    .then(readSmartReview);

const findQuiz = async (qid: string): Promise<Quiz | undefined> => {
  const quizzes = await rpc.api.quizzes["by-ids"]
    .$get({ query: { qids: [qid] } })
    .then(readResponse);
  return quizzes.find((quiz) => quiz.qid === qid);
};

/**
 * サーバーから次の表示を決め、問題を出すならその問題文も読む。
 * @param entry 画面を開いたときは "start"（開始 API）、解答の保存後と待ちの終わりは
 *   "current"（取得 API）。
 */
export async function loadSmartReview(
  entry: "start" | "current",
): Promise<SmartReviewStep> {
  let hasStarted = entry === "start";
  let result = hasStarted
    ? await startSmartReview()
    : await getCurrentSmartReview();
  let missingQid: string | null = null;

  for (;;) {
    const view = decideSmartReviewView(result, hasStarted);

    if (view.kind === "RESTART") {
      // 開始 API を呼ぶのは 1 回まで。呼んだあとは decideSmartReviewView が RESTART を返さない。
      result = await startSmartReview();
      hasStarted = true;
      continue;
    }
    if (view.kind !== "QUIZ") return { today: result.today, view };

    const quiz = await findQuiz(view.item.qid);
    if (quiz) return { today: result.today, view: { ...view, quiz } };

    // 読む間に問題が削除された、または見られなくなった。取得 API はその ReviewSessionItem を
    // 対象外にして次の問題を返すので、呼び直す。同じ問題がまた返るなら食い違いなので止める。
    if (missingQid === view.item.qid) {
      throw new Error("復習する問題を読み込めませんでした");
    }
    missingQid = view.item.qid;
    result = await getCurrentSmartReview();
  }
}

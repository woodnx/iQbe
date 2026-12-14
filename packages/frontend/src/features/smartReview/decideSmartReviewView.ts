import type { SmartReview, SmartReviewItem } from "@/utils/api-types";

/** 出す問題。削除された問題（qid が null）は出さないので、qid は必ずある。 */
export type SmartReviewQuizItem = SmartReviewItem & { qid: string };

/**
 * スマート復習の画面に何を出すか。
 *
 * - QUIZ: nextItemId の問題を出す。items は、何問目かを数えるための ReviewSession の項目。
 * - WAITING: 解き直しを待つ。waitMs が過ぎたら取得 API を呼び直す。
 * - COMPLETED: 今日の復習完了。
 * - NONE: 今日の復習対象が初めから無い。
 * - RESTART: 今日の復習は残っているが ReviewSession が無い。開始 API を呼び直す。
 * - ERROR: 開始 API を呼び直しても続けられない、または応答が食い違っている。
 */
export type SmartReviewView =
  | {
      kind: "QUIZ";
      item: SmartReviewQuizItem;
      isRetry: boolean;
      items: readonly SmartReviewItem[];
    }
  | { kind: "WAITING"; waitMs: number }
  | { kind: "COMPLETED" }
  | { kind: "NONE" }
  | { kind: "RESTART" }
  | { kind: "ERROR" };

/**
 * サーバーの応答から次の表示を決める。画面の側では出す問題や完了を判断しない。
 * @param hasStarted 今回の読み込みで、開始 API をもう呼んだか。呼んでも ReviewSession が
 *   無ければ、開始 API を呼び続けないよう ERROR にする。
 */
export function decideSmartReviewView(
  { session, today }: SmartReview,
  hasStarted: boolean,
): SmartReviewView {
  if (session?.status === "READY") {
    const item = session.items.find(
      (candidate) => candidate.itemId === session.nextItemId,
    );
    if (!item || item.qid === null) return { kind: "ERROR" };
    return {
      kind: "QUIZ",
      item: { ...item, qid: item.qid },
      isRetry: item.status === "RETRY_READY",
      items: session.items,
    };
  }

  if (session?.status === "WAITING") {
    if (session.nextAvailableAt === null) return { kind: "ERROR" };
    // 端末の時計はずれることがあるため、サーバーの時計どうしの差で待つ。
    const waitMs =
      Date.parse(session.nextAvailableAt) - Date.parse(session.serverTime);
    return { kind: "WAITING", waitMs: Math.max(0, waitMs) };
  }

  // session が null・COMPLETED・EMPTY のときは、今日の復習の状態で決める。
  if (today.status === "COMPLETED") return { kind: "COMPLETED" };
  if (today.status === "NONE") return { kind: "NONE" };
  return hasStarted ? { kind: "ERROR" } : { kind: "RESTART" };
}

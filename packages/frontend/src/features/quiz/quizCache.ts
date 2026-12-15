import type { Quiz } from "@/utils/api-types";
import { readResponse, rpc } from "@/utils/client";
import { QUIZZES_QUERY_KEY } from "@/utils/queryCache";
import { type QueryClient, useQuery } from "@tanstack/react-query";

/** qid を指定してクイズを取得する。見つからない（削除された）クイズは含まれない。 */
export function fetchQuizzesByIds(
  qids: string[],
  signal?: AbortSignal,
): Promise<Quiz[]> {
  return rpc.api.quizzes["by-ids"]
    .$get({ query: { qids } }, { init: { signal } })
    .then(readResponse);
}

/**
 * クイズ一覧のキャッシュ（["get", "/quizzes"] で始まるもの）すべてで、1 問をサーバーから
 * 取り直した内容に差し替える。演習の一覧は一度読んだら取り直さないので、編集後はこれで合わせる。
 * 履歴の一覧は同じ問題が解答ごとに並ぶので、行ごとの judgement は元のまま残す。
 */
export function replaceQuizInCaches(queryClient: QueryClient, fresh: Quiz) {
  queryClient.setQueriesData<Quiz[] | undefined>(
    { queryKey: QUIZZES_QUERY_KEY },
    (data) =>
      data?.map((quiz) =>
        quiz.qid === fresh.qid ? { ...fresh, judgement: quiz.judgement } : quiz,
      ),
  );
}

/**
 * 画面に出している 1 問のキャッシュのキー。クイズ一覧のキーで始めるので、
 * 編集モーダルなどが一覧のキャッシュを書き換えると、ここにも反映される。
 */
export const shownQuizQueryKey = (scope: string) =>
  [...QUIZZES_QUERY_KEY, "shown", scope] as const;

/**
 * 一覧のキャッシュを持たない画面（今日の復習）で、表示中の問題を編集後の内容に合わせる。
 * scope は表示ごとに変える（同じ問題をもう一度出すときは、その時点で読んだ内容から始める）。
 */
export function useShownQuiz(quiz: Quiz, scope: string): Quiz {
  const { data } = useQuery({
    queryKey: shownQuizQueryKey(scope),
    queryFn: ({ signal }) => fetchQuizzesByIds([quiz.qid], signal),
    initialData: [quiz],
    // 編集などで無効化されたときだけ取り直す
    staleTime: Infinity,
    gcTime: 0,
  });
  // 取り直したときに削除されていたら、読んだときの内容のまま出す
  return data.find((shown) => shown.qid === quiz.qid) ?? quiz;
}

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { bindObjectUrl, fetchQuizImage, quizImageQueryKey } from "./quizImages";

/** 画像を認証付きで取得し、<img src> に使える URL を返す。読み込み中は url が undefined。 */
export function useQuizImage(qid: string, imageId: string) {
  const query = useQuery({
    queryKey: quizImageQueryKey(imageId),
    queryFn: ({ signal }) => fetchQuizImage(qid, imageId, signal),
    // 画像の中身は imageId ごとに変わらないので、取り直さない
    staleTime: Infinity,
    retry: 1,
  });
  const [url, setUrl] = useState<string>();
  const blob = query.data;

  // URL の作成と解放を effect にまとめる。StrictMode で effect が 2 回走っても、
  // 解放した URL を使い続けないようにするため（useMemo で作ると解放後も残る）。
  useEffect(() => (blob ? bindObjectUrl(blob, setUrl) : undefined), [blob]);

  return { url, isError: query.isError };
}

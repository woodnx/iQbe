/** 対象の数に対する割合（%）。対象が 0 件なら 0。 */
export const percentOf = (count: number, total: number) =>
  total === 0 ? 0 : (count / total) * 100;

/** 1000 問のような大きな数も読みやすいように、3 桁ごとに区切る。 */
export const formatCount = (count: number) => count.toLocaleString("ja-JP");

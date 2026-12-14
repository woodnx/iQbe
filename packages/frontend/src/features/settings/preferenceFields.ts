import { PREFERENCE_RULES, type PreferenceKey } from "@/hooks/usePreferences";

/** 設定画面・今日の復習カード・演習の設定で、同じ名前と説明を出すための定義。 */
export const PREFERENCE_FIELDS: Readonly<
  Record<PreferenceKey, { label: string; description: string; suffix: string }>
> = {
  thinkingCountdownSeconds: {
    label: "シンキングタイムの秒数",
    description:
      "押してから答えるまでのカウントダウン。演習と今日の復習で使います",
    suffix: " 秒",
  },
  practiceQuizCount: {
    label: "1 回の演習の問題数",
    description: "演習を始めるときの問題数の初期値です",
    suffix: " 問",
  },
  learningStepMinutes: {
    label: "間違えた問題の再表示",
    description:
      "間違えた・スルーした問題を、何分後にもう一度出すか。今日の復習だけでなく、すべてのモードに効きます",
    suffix: " 分後",
  },
};

/** 範囲外・空の入力ならエラーの文言、正しければ null。 */
export function validatePreference(
  key: PreferenceKey,
  value: unknown,
): string | null {
  const { min, max } = PREFERENCE_RULES[key];
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
    ? null
    : `${min}〜${max} の整数を入力してください`;
}

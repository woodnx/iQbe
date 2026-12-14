import { ContextModalProps } from "@mantine/modals";
import { PreferencesEditor } from "@/features/settings/components/SettingPreferences";

// 再表示の分数は「今日の復習」の設定で変えるので、ここには出さない。
const PRACTICE_PREFERENCE_KEYS = [
  "thinkingCountdownSeconds",
  "practiceQuizCount",
] as const;

/** 演習に関わる個人設定（シンキングタイムの秒数と 1 回の演習の問題数）を変えるモーダル。 */
export function PracticeSettingModal({ context, id }: ContextModalProps) {
  return (
    <PreferencesEditor
      keys={PRACTICE_PREFERENCE_KEYS}
      onSaved={() => context.closeModal(id)}
    />
  );
}

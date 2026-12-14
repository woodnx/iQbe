import { notifications } from "@mantine/notifications";
import {
  pickPreferenceChanges,
  type PreferenceChanges,
  type Preferences,
} from "@/hooks/usePreferences";

interface Params {
  saved: Preferences;
  edited: Preferences;
  /** 保存済みの値を読み終えたか。読み終える前は、既定値で上書きしないよう保存しない。 */
  isLoaded: boolean;
  save: (changes: PreferenceChanges) => Promise<unknown>;
}

/**
 * 演習を始める前に、変えた設定だけを保存する。
 * 演習画面は保存後の シンキングタイムの秒数を読むので、保存が終わるまで待つ。
 * 演習を始めてよければ true、保存に失敗したら通知を出して false を返す。
 */
export async function savePracticeSettings({
  saved,
  edited,
  isLoaded,
  save,
}: Params): Promise<boolean> {
  const changes = isLoaded ? pickPreferenceChanges(saved, edited) : null;
  if (!changes) return true;
  try {
    await save(changes);
    return true;
  } catch {
    notifications.show({
      title: "設定の保存に失敗しました",
      message: "しばらくしてからやり直してください",
      color: "red",
    });
    return false;
  }
}

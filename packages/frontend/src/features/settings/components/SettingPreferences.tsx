import { Button, Group, Stack, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import {
  PREFERENCE_RULES,
  type PreferenceKey,
  type Preferences,
  pickPreferenceChanges,
  usePreferences,
  useUpdatePreferences,
} from "@/hooks/usePreferences";
import { validatePreference } from "../preferenceFields";
import { PreferenceNumberInput } from "./PreferenceNumberInput";

const ALL_KEYS = Object.keys(PREFERENCE_RULES) as PreferenceKey[];

interface FormProps {
  saved: Preferences;
  disabled: boolean;
  keys: readonly PreferenceKey[];
  onSaved: () => void;
}

function PreferencesForm({ saved, disabled, keys, onSaved }: FormProps) {
  const { mutate, isPending } = useUpdatePreferences();
  const form = useForm<Preferences>({
    initialValues: saved,
    validate: {
      thinkingCountdownSeconds: (value) =>
        validatePreference("thinkingCountdownSeconds", value),
      practiceQuizCount: (value) =>
        validatePreference("practiceQuizCount", value),
      learningStepMinutes: (value) =>
        validatePreference("learningStepMinutes", value),
    },
    validateInputOnChange: true,
  });
  // 表示していない項目は保存済みの値のままなので、変更として送られない。
  const changes = pickPreferenceChanges(saved, form.getValues());

  return (
    <form
      onSubmit={form.onSubmit((values) => {
        const submitted = pickPreferenceChanges(saved, values);
        if (!submitted) return;
        mutate(submitted, {
          onSuccess: () => {
            notifications.show({ title: "設定を保存しました", message: "" });
            onSaved();
          },
          onError: () =>
            notifications.show({
              title: "設定の保存に失敗しました",
              message: "しばらくしてからやり直してください",
              color: "red",
            }),
        });
      })}
    >
      <Stack>
        {keys.map((key) => (
          <PreferenceNumberInput
            key={key}
            preferenceKey={key}
            disabled={disabled}
            {...form.getInputProps(key)}
          />
        ))}
        <Group justify="right">
          <Button
            type="submit"
            loading={isPending}
            disabled={disabled || !changes}
          >
            保存
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

interface EditorProps {
  /** 表示する項目。省略するとすべて。 */
  keys?: readonly PreferenceKey[];
  /** 保存できたとき（モーダルを閉じるときなどに使う）。 */
  onSaved?: () => void;
}

/** 個人設定を編集して保存するフォーム。設定画面と今日の復習カードで使う。 */
export function PreferencesEditor({
  keys = ALL_KEYS,
  onSaved = () => {},
}: EditorProps) {
  const { preferences, isLoaded } = usePreferences();
  return (
    // フォームの初期値は作成時にだけ読まれるので、保存済みの値を読み終えたら作り直す。
    // 読み込み前は既定値を表示するだけにし、既定値を基準に保存して上書きしないよう操作させない。
    <PreferencesForm
      key={isLoaded ? "loaded" : "loading"}
      saved={preferences}
      disabled={!isLoaded}
      keys={keys}
      onSaved={onSaved}
    />
  );
}

export default function SettingPreferences() {
  return (
    <Stack>
      <Title order={3}>学習の設定</Title>
      <PreferencesEditor />
    </Stack>
  );
}

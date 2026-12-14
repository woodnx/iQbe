import { Button, Group, NumberInput, Stack, Title } from "@mantine/core";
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

const FIELDS: ReadonlyArray<{
  key: PreferenceKey;
  label: string;
  description: string;
  suffix: string;
}> = [
  {
    key: "thinkingCountdownSeconds",
    label: "Thinking の秒数",
    description:
      "押してから答えるまでのカウントダウン。演習と今日の復習で使います",
    suffix: " 秒",
  },
  {
    key: "practiceQuizCount",
    label: "1 回の演習の問題数",
    description: "演習を始めるときの問題数の初期値です",
    suffix: " 問",
  },
  {
    key: "learningStepMinutes",
    label: "間違えた問題の再表示",
    description:
      "間違えた・スルーした問題を、何分後にもう一度出すか。すべてのモードに効きます",
    suffix: " 分後",
  },
];

/** 範囲外・空の入力をエラーにする。 */
const validateValue = (key: PreferenceKey) => (value: unknown) => {
  const { min, max } = PREFERENCE_RULES[key];
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
    ? null
    : `${min}〜${max} の整数を入力してください`;
};

function PreferencesForm({
  saved,
  disabled,
}: {
  saved: Preferences;
  disabled: boolean;
}) {
  const { mutate, isPending } = useUpdatePreferences();
  const form = useForm<Preferences>({
    initialValues: saved,
    validate: {
      thinkingCountdownSeconds: validateValue("thinkingCountdownSeconds"),
      practiceQuizCount: validateValue("practiceQuizCount"),
      learningStepMinutes: validateValue("learningStepMinutes"),
    },
    validateInputOnChange: true,
  });
  const changes = pickPreferenceChanges(saved, form.getValues());

  return (
    <form
      onSubmit={form.onSubmit((values) => {
        const submitted = pickPreferenceChanges(saved, values);
        if (!submitted) return;
        mutate(submitted, {
          onSuccess: () =>
            notifications.show({ title: "設定を保存しました", message: "" }),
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
        {FIELDS.map(({ key, label, description, suffix }) => (
          <NumberInput
            key={key}
            disabled={disabled}
            label={label}
            description={description}
            suffix={suffix}
            min={PREFERENCE_RULES[key].min}
            max={PREFERENCE_RULES[key].max}
            allowDecimal={false}
            allowNegative={false}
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

export default function SettingPreferences() {
  const { preferences, isLoaded } = usePreferences();

  return (
    <Stack>
      <Title order={3}>学習の設定</Title>
      {/*
        フォームの初期値は作成時にだけ読まれるので、保存済みの値を読み終えたら作り直す。
        読み込み前は既定値を表示するだけにし、既定値を基準に保存して上書きしないよう操作させない。
      */}
      <PreferencesForm
        key={isLoaded ? "loaded" : "loading"}
        saved={preferences}
        disabled={!isLoaded}
      />
    </Stack>
  );
}

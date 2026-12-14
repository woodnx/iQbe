import { PreferenceNumberInput } from "@/features/settings/components/PreferenceNumberInput";
import { validatePreference } from "@/features/settings/preferenceFields";
import {
  usePreferences,
  useUpdatePreferences,
  type Preferences,
} from "@/hooks/usePreferences";
import { judgementSchema, type Judgement } from "@/utils/quizFilters";
import { Button, Checkbox, Collapse, Divider, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ContextModalProps } from "@mantine/modals";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useState } from "react";
import { savePracticeSettings } from "../savePracticeSettings";

interface InnerProps {
  isContainNA?: boolean;
  /** maxView は、このモーダルで決めた 1 回の演習の問題数。 */
  onTrain: (judgements: Judgement[], maxView: number) => void;
}

interface FormProps extends InnerProps {
  saved: Preferences;
  /** 保存済みの設定を読み終えたか。読み終える前は、既定値で上書きしないよう設定を保存しない。 */
  isLoaded: boolean;
  onClose: () => void;
}

function PracticeStartForm({
  isContainNA = true,
  onTrain,
  saved,
  isLoaded,
  onClose,
}: FormProps) {
  const [judgements, setJudgements] = useState<Judgement[]>(
    isContainNA
      ? ["wrong", "right", "through", "unanswered"]
      : ["wrong", "right", "through"],
  );
  const [isShuffle, setIsShuffle] = useState(true);
  // 設定の欄はふだんは隠し、「設定」を押したときだけ開く。
  const [isSettingOpened, setting] = useDisclosure(false);
  const [thinkingCountdownSeconds, setThinkingCountdownSeconds] = useState<
    number | string
  >(saved.thinkingCountdownSeconds);
  const [practiceQuizCount, setPracticeQuizCount] = useState<number | string>(
    saved.practiceQuizCount,
  );
  const { mutateAsync, isPending } = useUpdatePreferences();

  const secondsError = validatePreference(
    "thinkingCountdownSeconds",
    thinkingCountdownSeconds,
  );
  const countError = validatePreference("practiceQuizCount", practiceQuizCount);
  const hasError = Boolean(secondsError || countError);

  const start = async () => {
    if (hasError) return;
    const edited = {
      ...saved,
      thinkingCountdownSeconds: Number(thinkingCountdownSeconds),
      practiceQuizCount: Number(practiceQuizCount),
    };
    const canStart = await savePracticeSettings({
      saved,
      edited,
      isLoaded,
      save: mutateAsync,
    });
    if (!canStart) return;
    onTrain(judgements, edited.practiceQuizCount);
    onClose();
  };

  return (
    <>
      <Checkbox.Group
        label="問題の種類"
        defaultValue={judgements}
        value={judgements}
        onChange={(values) =>
          setJudgements(values.map((value) => judgementSchema.parse(value)))
        }
      >
        <Stack mt="xs">
          <Checkbox
            defaultChecked
            label="正答した問題"
            color="green"
            value="right"
          />
          <Checkbox
            defaultChecked
            label="誤答した問題"
            color="red"
            value="wrong"
          />
          <Checkbox
            defaultChecked
            label="スルーした問題"
            color="gray"
            value="through"
          />
          {isContainNA && (
            <Checkbox
              defaultChecked
              label="未回答の問題"
              color="black"
              value="unanswered"
            />
          )}
        </Stack>
      </Checkbox.Group>
      <Divider my="md" />
      <Checkbox
        defaultChecked
        label="シャッフル"
        checked={isShuffle}
        onChange={(event) => setIsShuffle(event.currentTarget.checked)}
      />
      <Button
        variant="subtle"
        color="gray"
        size="compact-sm"
        mt="md"
        rightSection={
          isSettingOpened ? (
            <IconChevronUp size={16} />
          ) : (
            <IconChevronDown size={16} />
          )
        }
        onClick={setting.toggle}
      >
        設定
      </Button>
      <Collapse expanded={isSettingOpened}>
        <Stack mt="xs">
          <PreferenceNumberInput
            preferenceKey="thinkingCountdownSeconds"
            value={thinkingCountdownSeconds}
            onChange={setThinkingCountdownSeconds}
            error={secondsError}
            disabled={!isLoaded}
          />
          <PreferenceNumberInput
            preferenceKey="practiceQuizCount"
            value={practiceQuizCount}
            onChange={setPracticeQuizCount}
            error={countError}
            disabled={!isLoaded}
          />
        </Stack>
      </Collapse>
      <Button
        color="green"
        mt="md"
        radius="md"
        variant="filled"
        fullWidth
        loading={isPending}
        disabled={hasError}
        onClick={start}
      >
        演習を開始
      </Button>
    </>
  );
}

export function PracticeStartModal({
  context,
  id,
  innerProps,
}: ContextModalProps<InnerProps>) {
  const { preferences, isLoaded } = usePreferences();
  return (
    // 入力欄の初期値は作成時にだけ読まれるので、保存済みの値を読み終えたら作り直す。
    <PracticeStartForm
      key={isLoaded ? "loaded" : "loading"}
      {...innerProps}
      saved={preferences}
      isLoaded={isLoaded}
      onClose={() => context.closeModal(id)}
    />
  );
}

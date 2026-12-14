import { NumberInput, type NumberInputProps } from "@mantine/core";
import { PREFERENCE_RULES, type PreferenceKey } from "@/hooks/usePreferences";
import { PREFERENCE_FIELDS } from "../preferenceFields";

interface Props extends NumberInputProps {
  preferenceKey: PreferenceKey;
}

/** 個人設定 1 項目の入力欄。名前・説明・単位・範囲は項目から決める。 */
export function PreferenceNumberInput({ preferenceKey, ...others }: Props) {
  const { label, description, suffix } = PREFERENCE_FIELDS[preferenceKey];
  const { min, max } = PREFERENCE_RULES[preferenceKey];
  return (
    <NumberInput
      label={label}
      description={description}
      suffix={suffix}
      min={min}
      max={max}
      allowDecimal={false}
      allowNegative={false}
      {...others}
    />
  );
}

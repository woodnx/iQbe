import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PracticeSettingModal } from "./components/PracticeSettingModal";

const mocks = vi.hoisted(() => ({
  editors: [] as Array<{ keys?: readonly string[]; onSaved?: () => void }>,
}));
vi.mock("@/features/settings/components/SettingPreferences", () => ({
  PreferencesEditor: (props: (typeof mocks.editors)[number]) => {
    mocks.editors.push(props);
    return null;
  },
}));

it("シンキングタイムの秒数と演習の問題数だけを変えられ、保存したら閉じる", () => {
  const closeModal = vi.fn();
  renderToString(
    createElement(PracticeSettingModal, {
      id: "setting",
      context: { closeModal } as never,
      innerProps: {},
    }),
  );

  expect(mocks.editors).toHaveLength(1);
  expect(mocks.editors[0].keys).toEqual([
    "thinkingCountdownSeconds",
    "practiceQuizCount",
  ]);
  mocks.editors[0].onSaved?.();
  expect(closeModal).toHaveBeenCalledWith("setting");
});

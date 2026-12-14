import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserPreferenceRulesDTO } from "backend/dto";
import type {
  ClientResponse,
  InferRequestType,
  InferResponseType,
} from "hono/client";
import { readResponse, rpc } from "@/utils/client";

export type Preferences = InferResponseType<
  typeof rpc.api.preferences.$get,
  200
>;
export type PreferenceChanges = InferRequestType<
  typeof rpc.api.preferences.$patch
>["json"];
export type PreferenceKey = keyof Preferences;

/**
 * 入力欄の範囲と既定値。バックエンドの domains/UserPreference の ValueObject と同じ値にする。
 * 実行時の値は RPC の型から取り出せないためここにも置き、ずれたら UserPreferenceRulesDTO との型検査で失敗させる。
 */
export const PREFERENCE_RULES = {
  thinkingCountdownSeconds: { min: 1, max: 10, defaultValue: 5 },
  practiceQuizCount: { min: 1, max: 100, defaultValue: 100 },
  learningStepMinutes: { min: 1, max: 60, defaultValue: 1 },
} as const satisfies UserPreferenceRulesDTO;

export const DEFAULT_PREFERENCES: Preferences = {
  thinkingCountdownSeconds:
    PREFERENCE_RULES.thinkingCountdownSeconds.defaultValue,
  practiceQuizCount: PREFERENCE_RULES.practiceQuizCount.defaultValue,
  learningStepMinutes: PREFERENCE_RULES.learningStepMinutes.defaultValue,
};

export const preferencesQueryKey = ["get", "/preferences"] as const;

// readResponse は 2xx 以外で例外を投げるので、返るのは 200 の応答だけ。
const readPreferences = (response: ClientResponse<unknown, number, string>) =>
  readResponse(response) as Promise<Preferences>;

/** 保存済みの値から、変わった項目だけを取り出す。PATCH は空の変更を受け付けないので、変更が無ければ null。 */
export function pickPreferenceChanges(
  saved: Preferences,
  edited: Preferences,
): PreferenceChanges | null {
  const keys = Object.keys(PREFERENCE_RULES) as PreferenceKey[];
  const changes = Object.fromEntries(
    keys
      .filter((key) => edited[key] !== saved[key])
      .map((key) => [key, edited[key]]),
  ) as PreferenceChanges;
  return Object.keys(changes).length > 0 ? changes : null;
}

/**
 * 個人設定。読み込み中や取得に失敗したときは既定値を返し、画面を止めない。
 * isLoaded で、保存済みの値を読み終えたかどうかが分かる。
 */
export const usePreferences = () => {
  const { data, isSuccess } = useQuery({
    queryKey: preferencesQueryKey,
    queryFn: ({ signal }) =>
      rpc.api.preferences.$get({}, { init: { signal } }).then(readPreferences),
    staleTime: Infinity,
  });
  return { preferences: data ?? DEFAULT_PREFERENCES, isLoaded: isSuccess };
};

/** 個人設定の更新。保存後の値でキャッシュを置き換え、ほかの画面にもすぐ反映する。 */
export const useUpdatePreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["patch", "/preferences"],
    mutationFn: (changes: PreferenceChanges) =>
      rpc.api.preferences.$patch({ json: changes }).then(readPreferences),
    onSuccess: (saved) => {
      queryClient.setQueryData(preferencesQueryKey, saved);
    },
  });
};

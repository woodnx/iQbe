# 個人設定

> Issue: [#298](https://github.com/woodnx/iQbe/issues/298)。設計判断: [ADR 0003](../decisions/0003-learning-step-per-user.md)。

## 目的

演習と今日の復習の進め方を、利用者ごとに変えられるようにする。

## 設定の項目

| 項目                       | キー                       | 範囲   | 既定値 | 使われる場所                                                       |
| -------------------------- | -------------------------- | ------ | ------ | ------------------------------------------------------------------ |
| シンキングタイムの秒数     | `thinkingCountdownSeconds` | 1〜10  | 5      | 演習と今日の復習の、押してから答えるまでの秒数                     |
| 1 回の演習の問題数         | `practiceQuizCount`        | 1〜100 | 100    | 演習を始めるときの問題数の初期値                                   |
| 間違えた問題の再表示（分） | `learningStepMinutes`      | 1〜60  | 1      | 間違えた・スルーした問題を次に出すまでの時間。すべてのモードに効く |

- 保存していない利用者には既定値を使う。
- 範囲と既定値はバックエンドのドメインが持つ（`domains/UserPreference/` の各値オブジェクトの `MIN`・`MAX`・`DEFAULT`）。フロントエンドにも同じ値（`PREFERENCE_RULES`）があるが、`UserPreferenceRulesDTO` で型を合わせているので、片方だけ変えると `pnpm typecheck` が失敗する。

## 変更できる画面

どこで変えても同じ設定を書き換える。保存すると、ほかの画面にもすぐ反映される。

| 画面                                                 | 変えられる項目                                     | 保存のしかた                                               |
| ---------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| 設定の「アカウント」タブ                             | 3 つすべて                                         | 保存ボタン                                                 |
| ホームの「今日の復習」カードの歯車ボタン             | 秒数・再表示の分数                                 | 保存ボタン。保存したら閉じる                               |
| /training 上部の「演習の設定」ボタン                 | 秒数・問題数                                       | 保存ボタン。保存したら閉じる                               |
| 「演習を始める」モーダル（トレーニング・ライブラリ） | 秒数・問題数（ふだんは隠してあり、「設定」で開く） | 「演習を開始」を押すと、変えた項目だけを保存してから始める |

「演習を始める」モーダルで変えた値も設定として保存される。その回だけ変える使い方はできない。

## 実現方法

### 保存

- テーブル `user_preferences`（1 利用者 1 行）。行は初めて保存したときに作る（upsert）。
- API は `GET /api/preferences`（3 つの値を返す。行が無ければ既定値）と `PATCH /api/preferences`（変えた項目だけを送る）。
  - `PATCH` は、知らない項目や空の変更を 400 にする。空の変更で行だけ作ると、その時点の既定値が保存され、後から既定値を変えても追従しなくなるため。

### フロントエンドでの使い方

- `hooks/usePreferences.ts` の `usePreferences()` で読み、`useUpdatePreferences()` で保存する。保存後は TanStack Query のキャッシュを置き換え、ほかの画面にすぐ反映する。
- 読み込み中や取得に失敗したときは既定値を返し、画面を止めない。読み終えたかどうかは `isLoaded` で分かる。読み終える前は入力欄を無効にし、既定値で上書き保存しないようにする。
- 秒数：`PracticeSceneChanger`・`SmartReviewScreen` が `countLimit` に使う。
- 問題数：URL の `maxView` に入れる値として使う。
  - 演習画面に直接入る経路：`FilteringForm` の「表示問題数」の初期値（`initialMaxView`）。
  - トレーニング・ライブラリから始める経路：「演習を始める」モーダル（`PracticeStartModal`）が `onTrain(judgements, maxView)` で渡す。

### 再表示の分数

FSRS の学習・再学習ステップ（`learning_steps`・`relearning_steps`）として使う。解答を保存するとき（`PracticeUseCase`）に設定を読み、その分数で次の期限を決め、分数を `histories.learning_step_minutes` に記録する。過去の解答を計算し直すときは、記録された分数を使う。理由は [ADR 0003](../decisions/0003-learning-step-per-user.md) を参照。

## 守るべき条件

- 設定を変えても、すでに決まった期限は変わらない。次の解答から新しい分数が使われる。
- 他の端末で変えた設定は、画面を読み込み直すまで反映されない（`staleTime: Infinity`）。

## 今は対応しないこと

- 一覧画面（マイリスト・お気に入り・履歴・検索・問題集）から始める演習の問題数。今は一覧の表示件数と演習の問題数を同じ `maxView` で兼ねているため。一覧を無限スクロールに変えるときにあわせて考える。
- 演習を始める前に、その回だけ問題数を決めること。
- スルーまでの時間（`ignoreLimit`）の設定。

## 読み始める箇所

- バックエンド：`packages/backend/src/domains/UserPreference/index.ts`、`applications/usecases/UserPreference/`、`routes/preferences.ts`
- フロントエンド：`packages/frontend/src/hooks/usePreferences.ts`、`features/settings/components/SettingPreferences.tsx`（`PreferencesEditor`）、`features/settings/preferenceFields.ts`
- 再表示の分数：`packages/backend/src/domains/UserQuizState/ReviewScheduler.ts`、`applications/usecases/PracticeUseCase.ts`

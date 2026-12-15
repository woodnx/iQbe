# クイズの画像

> Issue: [#329](https://github.com/woodnx/iQbe/issues/329)。設計判断: [ADR 0005](../decisions/0005-private-quiz-image-storage.md)。

## 目的

答えに画像を添えて、文字だけでは伝わらない答え（地図・人物・図形など）を確認できるようにする。

## 現在の範囲

| 項目           | 内容                                                                  |
| -------------- | --------------------------------------------------------------------- |
| 画像を置く場所 | 答えのみ（`role: "answer"`）。問題文の画像は未対応                    |
| 枚数           | 1 問あたり 4 枚まで（`MAX_QUIZ_IMAGES_PER_ROLE`）                     |
| 形式           | PNG・JPEG・GIF・WebP。SVG は受け付けない                              |
| サイズ         | 1 枚 4 MiB まで（`MAX_QUIZ_IMAGE_BYTES`）                             |
| 表示順         | 追加した順。並べ替えは未対応。削除しても残りの番号は詰めない          |
| 見られる人     | クイズの作成者のみ。ほかの利用者には、存在しない画像と同じ 404 を返す |

フロントエンド（編集モーダルでの追加・削除、演習画面での表示）は未実装。

## API

| メソッドとパス                                | 内容                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| `POST /api/quizzes/:qid/images`               | multipart で `role` と `file` を送り、末尾に追加する。201 で `imageId` を返す |
| `GET /api/quizzes/:qid/images/:imageId`       | 画像の中身を返す。`Cache-Control: private`、`X-Content-Type-Options: nosniff` |
| `DELETE /api/quizzes/:qid/images/:imageId`    | 画像を削除する。204                                                           |
| クイズの取得（`GET /api/quizzes`、`/by-ids`） | 各クイズに `answerImages: { imageId }[]`（表示順）が付く                      |

画像は `Authorization` ヘッダーが必要なため、`<img src>` に直接 URL を書いても表示できない。フロントエンドでは認証付きで取得した `Blob` から表示用の URL を作る。

## 仕組み

- 画像の情報は `quiz_images` テーブル、ファイル本体は `QUIZ_IMAGE_DIR`（未設定なら `packages/backend/storage/quiz-images`）に置く。`public/` 以下は認証なしで配信されるため使わない。
- 形式は、ブラウザが申告する Content-Type ではなく、ファイルの先頭バイトで判定する（`detectQuizImageType`）。ファイル名はサーバーが UUID で付ける。
- 追加は、クイズの行をロック（`lockQuiz`）してから枚数を数えるので、同時に追加しても上限を超えない。
- 追加はファイルを書いてから DB に登録し、登録に失敗したらファイルを消す。削除は DB から消してからファイルを消す。どちらの順でも「DB にはあるのにファイルが無い」状態は作らない。
- クイズを削除すると、`quiz_images` の行は外部キーで消える。ファイルは残る（未対応）。

## 運用上の注意

- Docker では `QUIZ_IMAGE_DIR` をボリュームにしないと、コンテナを作り直したときに画像が消える（未対応）。

## 読み始める場所

- `packages/backend/src/applications/usecases/QuizImage/`：追加・取得・削除のユースケース
- `packages/backend/src/domains/QuizImage/`：上限・形式の判定・リポジトリとストレージのインターフェース
- `packages/backend/src/interfaces/infra/LocalQuizImageStorage.ts`：ファイルの保存場所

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

## 画像を追加・削除できる画面

| 画面                     | 保存のタイミング                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| クイズの編集モーダル     | 追加・削除したその場で保存する。フォームの「保存」とは別                                                 |
| クイズの作成（シングル） | 選んだ画像は手元に置き、プレビューだけ出す。クイズを作った後、返ってきた `qid` に選んだ順で 1 枚ずつ送る |

- 作成では、クイズはできたが画像の一部を送れなかったときに、編集から追加し直すよう案内する。
- 演習画面での表示は未実装。

## API

| メソッドとパス                                | 内容                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| `POST /api/quizzes/:qid/images`               | multipart で `role` と `file` を送り、末尾に追加する。201 で `imageId` を返す |
| `GET /api/quizzes/:qid/images/:imageId`       | 画像の中身を返す。`Cache-Control: private`、`X-Content-Type-Options: nosniff` |
| `DELETE /api/quizzes/:qid/images/:imageId`    | 画像を削除する。204                                                           |
| クイズの取得（`GET /api/quizzes`、`/by-ids`） | 各クイズに `answerImages: { imageId }[]`（表示順）が付く                      |
| クイズの作成（`POST /api/quizzes`）           | 201 で作ったクイズの `qid` を返す。作成直後に画像を送るため                   |

画像は `Authorization` ヘッダーが必要なため、`<img src>` に直接 URL を書いても表示できない。フロントエンドでは認証付きで取得した `Blob` から表示用の URL を作る（`useQuizImage`）。画像のキャッシュのキーは `["quiz-image", imageId]` で、クイズ一覧のキー `["get", "/quizzes"]` で始めない。一覧のキャッシュを書き換える処理が、同じキーで始まるキャッシュをクイズの配列として扱うため。

## 仕組み

- 画像の情報は `quiz_images` テーブル、ファイル本体は `QUIZ_IMAGE_DIR`（未設定なら `packages/backend/storage/quiz-images`）に置く。`public/` 以下は認証なしで配信されるため使わない。
- 形式は、ブラウザが申告する Content-Type ではなく、ファイルの先頭バイトで判定する（`detectQuizImageType`）。ファイル名はサーバーが UUID で付ける。
- 追加は、クイズの行をロック（`lockQuiz`）してから枚数を数えるので、同時に追加しても上限を超えない。
- 追加はファイルを書いてから DB に登録し、登録に失敗したらファイルを消す。削除は DB から消してからファイルを消す。どちらの順でも「DB にはあるのにファイルが無い」状態は作らない。
- クイズを削除すると、`quiz_images` の行は外部キーで消える。ファイルは、クイズを消すユースケース（`DeleteQuizUseCase`・`DeleteWorkbookUseCase`）が、トランザクションの中で消す前に集め（`collectQuizImageFiles`）、コミットの後で消す（`deleteQuizImageFiles`）。コミット前に消すと、ロールバックしたときに DB の行だけが残るため。
- クイズを消すときもクイズの行をロックするので、削除の途中で画像が追加されてファイルだけが残ることはない。削除された後の追加は 404 になる。

## 運用上の注意

- Docker では `compose_example.yml` が `QUIZ_IMAGE_DIR=/iQbe/storage/quiz-images` を設定し、名前付きボリューム `quiz-images` に置く。ボリュームを消すと画像も消える。
- 未設定のときの保存先は実行時のカレントディレクトリが基準になる。`pnpm start` ではバックエンドのパッケージ内（`packages/backend/storage/quiz-images`）。
- ファイルの削除に失敗しても、クイズや画像の削除は成功として扱う。使われないファイルが残ることがあるが、掃除する仕組みはまだない。

## 読み始める場所

- `packages/backend/src/applications/usecases/QuizImage/`：追加・取得・削除のユースケース
- `packages/backend/src/domains/QuizImage/`：上限・形式の判定・リポジトリとストレージのインターフェース
- `packages/backend/src/interfaces/infra/LocalQuizImageStorage.ts`：ファイルの保存場所

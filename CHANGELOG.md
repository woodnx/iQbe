# Changelog

## [4.4.0](https://github.com/woodnx/iQbe/compare/v4.3.1...v4.4.0) (2026-12-15)


### Features

* **backend:** クイズの作成時に作ったクイズの qid を返す ([d02fcfb](https://github.com/woodnx/iQbe/commit/d02fcfb6e48fb6b380327abeb52ab16e02dd16fd)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **backend:** クイズの削除時に画像ファイルも削除する ([da617ff](https://github.com/woodnx/iQbe/commit/da617fff7a49d2f6f4aa2a68e7acfac30f8dbfe8)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **backend:** クイズの答えに画像を添付する API を追加 ([8016755](https://github.com/woodnx/iQbe/commit/80167557ed73cea10f83ca0432b8c9a01d2a5a6e)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **backend:** スマート復習の ReviewSession と開始・取得 API を追加 ([d248c10](https://github.com/woodnx/iQbe/commit/d248c10d93dc0e2c686a249f58f6a38d54c818e8)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **backend:** 個人設定を保存・取得する API を追加 ([07d7fde](https://github.com/woodnx/iQbe/commit/07d7fde9f599297d4fce6e8773347ebf074dbba8)), closes [#298](https://github.com/woodnx/iQbe/issues/298)
* **backend:** 問題集を削除すると含まれるクイズも削除する ([dd35377](https://github.com/woodnx/iQbe/commit/dd35377a87c9621f42f67b8fd56f6a9de722ec80)), closes [#287](https://github.com/woodnx/iQbe/issues/287)
* **backend:** 演習で間違えた問題を進行中の今日の復習セッションに再表示待ちとして加える ([b2d4b1d](https://github.com/woodnx/iQbe/commit/b2d4b1d9d29183a5d7bff023c548e10185f07338)), closes [#324](https://github.com/woodnx/iQbe/issues/324)
* **backend:** 解答 API からスマート復習を進める ([c8ccd0f](https://github.com/woodnx/iQbe/commit/c8ccd0f058bcdf0ab2f44c275baf8a2702f9625a)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **backend:** 間違えた問題の再表示の分数を個人設定から使う ([ba2cd3c](https://github.com/woodnx/iQbe/commit/ba2cd3cebb398708ea2bd03d338ef17a17fea332)), closes [#298](https://github.com/woodnx/iQbe/issues/298)
* **frontend:** 「今日の復習」カードで進み具合を割合の円で示す ([2aa04d5](https://github.com/woodnx/iQbe/commit/2aa04d5d2605cb11934aeafc9e43ae76d8be46a2)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **frontend:** 「今日の復習」カードを横の棒で進み具合を示す形にする ([dabd7e9](https://github.com/woodnx/iQbe/commit/dabd7e92d2a8ebbed8a703cdefadc487d7b60b33)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **frontend:** Thinking の秒数と演習の問題数を個人設定から使う ([fc5556c](https://github.com/woodnx/iQbe/commit/fc5556c08cd074eb57eb89c2726fba38f1a9d51b)), closes [#298](https://github.com/woodnx/iQbe/issues/298)
* **frontend:** クイズの作成・編集で答えの画像を追加できるようにする ([7f568f8](https://github.com/woodnx/iQbe/commit/7f568f89d4ead84bb2758bdae90b7e4e020d1d6c)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** クイズの別解を編集できるようにする ([a389084](https://github.com/woodnx/iQbe/commit/a3890846955f7d665d0531682da59e9b9b30171e))
* **frontend:** クイズ一覧で答えの画像を表示できるようにする ([24513ff](https://github.com/woodnx/iQbe/commit/24513ff8301e79734f027d1f5384d78ac9c48b93)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** スマート復習の画面とホームの「今日の復習」カードを追加 ([7067bed](https://github.com/woodnx/iQbe/commit/7067bede46fcf78032b2f476d42aa241f8bb3d78)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **frontend:** ホームの「今日の復習」カードで進み具合を円グラフで示す ([752e0ce](https://github.com/woodnx/iQbe/commit/752e0ce66952f68753fc1673dd8492f8203715bc)), closes [#315](https://github.com/woodnx/iQbe/issues/315)
* **frontend:** 今日の復習カードと演習画面から個人設定を変更できるようにする ([e5d68e5](https://github.com/woodnx/iQbe/commit/e5d68e56cff2529ac4c7d5852631aa916f678d81)), closes [#298](https://github.com/woodnx/iQbe/issues/298)
* **frontend:** 今日の復習で何問目かと再表示待ちの残り時間を表示する ([7778817](https://github.com/woodnx/iQbe/commit/7778817b92cf59c296e254c0b1119e7093b8fdaf))
* **frontend:** 問題集の削除ダイアログでクイズと解答履歴も消えることを伝える ([8b1a143](https://github.com/woodnx/iQbe/commit/8b1a143ffdc18bd6cbccd4200b888cb227d4db35)), closes [#287](https://github.com/woodnx/iQbe/issues/287)
* **frontend:** 問題集を削除したらトップページへ戻る ([fe32cbb](https://github.com/woodnx/iQbe/commit/fe32cbbdabe8327a44a05bc9405f80750f34ffa7)), closes [#287](https://github.com/woodnx/iQbe/issues/287)
* **frontend:** 演習で答えの画像を表示する ([41f54d3](https://github.com/woodnx/iQbe/commit/41f54d38b6bf191939e5f714ee82122b15e42372)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** 演習のボタンの帯の背景をぼかす ([25b3979](https://github.com/woodnx/iQbe/commit/25b39796d65513eea77f160c2e7716fde319e526)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** 演習の判定ボタンと早押しボタンを画面下に固定する ([7b0dbf5](https://github.com/woodnx/iQbe/commit/7b0dbf522b97e1d522e042c8702d1aa9393276f2)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** 演習中にクイズを編集できるようにする ([c2eaf79](https://github.com/woodnx/iQbe/commit/c2eaf794a47d93a1cc41532143d09796888709c5)), closes [#330](https://github.com/woodnx/iQbe/issues/330)
* **frontend:** 演習画面の問題表示と「演習をやめる」の見た目を整える ([78f5670](https://github.com/woodnx/iQbe/commit/78f5670ea79bfe0cd2cb18bf913b853c5c3970ff))


### Bug Fixes

* **frontend:** クイズカードの別解を答えの段落の中に入れ子にしない ([bc426ec](https://github.com/woodnx/iQbe/commit/bc426ec87b1fcc35d34d9804cd639e0457a4014e))
* **frontend:** クイズの編集から開いた問題集の新規作成を編集ダイアログの手前に表示する ([fe6f959](https://github.com/woodnx/iQbe/commit/fe6f959d85ef71205243f2f5094227ad7251172c))
* **frontend:** クイズを編集すると別解が消える不具合を修正 ([143d266](https://github.com/woodnx/iQbe/commit/143d2666f46851c620b0453d9704e205e81aed0a))
* **frontend:** スマホのフッターの演習ボタンで演習ページを開くようにする ([ef18ce9](https://github.com/woodnx/iQbe/commit/ef18ce934b944cc2e11fab0f0b6e3399184fb1ca))
* **frontend:** 問題集の削除後にクイズ一覧と問題数のキャッシュも取り直す ([edbd8db](https://github.com/woodnx/iQbe/commit/edbd8dbe635d692379cfe93786f750f9dd677d05)), closes [#287](https://github.com/woodnx/iQbe/issues/287)
* **frontend:** 問題集の発行年月日を入れて保存するとエラーになる不具合を修正 ([0324359](https://github.com/woodnx/iQbe/commit/032435928205113879d8813adec24526c45610d0))
* **frontend:** 演習中にクイズを編集したあとの内容を表示に反映する ([48ecf94](https://github.com/woodnx/iQbe/commit/48ecf94ba137b66a9d69651a92cc039c59508202)), closes [#329](https://github.com/woodnx/iQbe/issues/329)
* **frontend:** 演習履歴のカレンダーの印がスマホのフッターに重ならないようにする ([6ed6dbb](https://github.com/woodnx/iQbe/commit/6ed6dbbe5432e3d30c8114d68b141977fe4f147b))

## [4.3.1](https://github.com/woodnx/iQbe/compare/v4.3.0...v4.3.1) (2026-12-05)


### Bug Fixes

* build 時に migate を実行するように ([b877270](https://github.com/woodnx/iQbe/commit/b877270502cade653fcd09a52b08924399bbecfd))
* library から演習する際に，他のworkbook が混入する問題を修正 ([1e41bc5](https://github.com/woodnx/iQbe/commit/1e41bc5b9e32813038960058f008cbb55f975025))

## [4.3.0](https://github.com/woodnx/iQbe/compare/v4.2.0...v4.3.0) (2026-11-09)


### Features

* CSVインポートのカラム対応を拡張 ([9cd3098](https://github.com/woodnx/iQbe/commit/9cd30982408f3db995db92e08e40d1e79171e5a5))


### Bug Fixes

* pnpm スキルディレクトリ設定を修正 ([66d8e76](https://github.com/woodnx/iQbe/commit/66d8e76645ed8a6cec63c4e9fcda1a71eea975c9))
* 回答記録の整合性を改善 ([1b8ca5d](https://github.com/woodnx/iQbe/commit/1b8ca5d193eca0ffb0659826a909ab6b135b557c))

## [4.2.0](https://github.com/woodnx/iQbe/compare/v4.1.9...v4.2.0) (2026-10-30)


### Features

* `workbook`，`mylist`のリストを取得するときに practice の情報を追加 ([#289](https://github.com/woodnx/iQbe/issues/289)) ([159c61a](https://github.com/woodnx/iQbe/commit/159c61a63e9f84adb3d805213c0a8c006a0ad5b7)), closes [#281](https://github.com/woodnx/iQbe/issues/281)
* **frontend:** change design ([#286](https://github.com/woodnx/iQbe/issues/286)) ([e6a1d76](https://github.com/woodnx/iQbe/commit/e6a1d76d5b62a2c93b9314ce65482bf394443504)), closes [#275](https://github.com/woodnx/iQbe/issues/275)
* history 一覧 ([#292](https://github.com/woodnx/iQbe/issues/292)) ([fef1619](https://github.com/woodnx/iQbe/commit/fef1619b830ae827d61687a1c7963e97e9a33f67))


### Bug Fixes

* Increased debounce timing ([#274](https://github.com/woodnx/iQbe/issues/274)) ([76e6522](https://github.com/woodnx/iQbe/commit/76e6522b0bd654dc4abb7cde08c5577a7f2acf79)), closes [#273](https://github.com/woodnx/iQbe/issues/273)
* pagenation が表示されない問題を修正 ([#288](https://github.com/woodnx/iQbe/issues/288)) ([881a941](https://github.com/woodnx/iQbe/commit/881a94172b9b84e353bef38ea78fe8bdb0cd1423))
* すべての mutate に楽観的更新を追加 ([#271](https://github.com/woodnx/iQbe/issues/271)) ([91b0bda](https://github.com/woodnx/iQbe/commit/91b0bda8a2439fdc80189ce423d69fae3afe56a3))

## [4.1.9](https://github.com/woodnx/iQbe/compare/v4.1.8...v4.1.9) (2026-02-06)


### Bug Fixes

* visibility issue for non-public settings and refactor category use cases ([#267](https://github.com/woodnx/iQbe/issues/267)) ([2b585ea](https://github.com/woodnx/iQbe/commit/2b585ea4d81f2f7609bdc11d5ab09108d58e5722))

## [4.1.8](https://github.com/woodnx/iQbe/compare/v4.1.7...v4.1.8) (2025-12-30)


### Bug Fixes

* build error ([#264](https://github.com/woodnx/iQbe/issues/264)) ([842f230](https://github.com/woodnx/iQbe/commit/842f230c17ec2321af98329adb0776d4406bc82b))

## [4.1.7](https://github.com/woodnx/iQbe/compare/v4.1.6...v4.1.7) (2025-12-25)


### Bug Fixes

* pnpm start時にエラーが出る問題を修正 ([#262](https://github.com/woodnx/iQbe/issues/262)) ([f235a95](https://github.com/woodnx/iQbe/commit/f235a95014ec7a8feb62740f8300e3fcafecd96d))

## [4.1.6](https://github.com/woodnx/iQbe/compare/v4.1.5...v4.1.6) (2025-12-25)


### Bug Fixes

* ビルドが通らない問題を修正 ([#260](https://github.com/woodnx/iQbe/issues/260)) ([b93f394](https://github.com/woodnx/iQbe/commit/b93f39450c1f04939d793290dca0fe58dcc9887e))

## [4.1.5](https://github.com/woodnx/iQbe/compare/v4.1.4...v4.1.5) (2025-12-18)


### Bug Fixes

* lockfile bug ([#258](https://github.com/woodnx/iQbe/issues/258)) ([1e2985f](https://github.com/woodnx/iQbe/commit/1e2985ffca3135cbdd16f3a9c0920cf2f692117b))

## [4.1.4](https://github.com/woodnx/iQbe/compare/v4.1.3...v4.1.4) (2025-12-17)


### Bug Fixes

* filtering bug ([#256](https://github.com/woodnx/iQbe/issues/256)) ([4a3d33a](https://github.com/woodnx/iQbe/commit/4a3d33a59a7e0d2ae55f28492bdaeb9f2a6a63a9))

## [4.1.3](https://github.com/woodnx/iQbe/compare/v4.1.2...v4.1.3) (2025-08-05)


### Bug Fixes

* an issue where the skip button could not be pressed after pressing the button and skipping ([#251](https://github.com/woodnx/iQbe/issues/251)) ([ebfcf18](https://github.com/woodnx/iQbe/commit/ebfcf187f0e751c7357cc29906ecb5c00a8b6518)), closes [#250](https://github.com/woodnx/iQbe/issues/250)

## [4.1.2](https://github.com/woodnx/iQbe/compare/v4.1.1...v4.1.2) (2025-07-03)


### Performance Improvements

* Memoize `useInterval` system processing ([#243](https://github.com/woodnx/iQbe/issues/243)) ([6a1843a](https://github.com/woodnx/iQbe/commit/6a1843a94781dc8bc117d53a56d87c616b751796)), closes [#238](https://github.com/woodnx/iQbe/issues/238)

## [4.1.1](https://github.com/woodnx/iQbe/compare/v4.1.0...v4.1.1) (2025-06-25)


### Bug Fixes

* build error ([#236](https://github.com/woodnx/iQbe/issues/236)) ([2fbb9f7](https://github.com/woodnx/iQbe/commit/2fbb9f7728394e3374e3559af97498cf631e4e54))

## [4.1.0](https://github.com/woodnx/iQbe/compare/v4.0.6...v4.1.0) (2025-06-25)


### Features

* stopped creating published quiz ([#234](https://github.com/woodnx/iQbe/issues/234)) ([123d4a2](https://github.com/woodnx/iQbe/commit/123d4a2a6ec57c8d8db9b2fae511c174449f4535))

## [4.0.6](https://github.com/woodnx/iQbe/compare/v4.0.5...v4.0.6) (2025-04-06)


### Bug Fixes

* favorite query error Fixes [#221](https://github.com/woodnx/iQbe/issues/221) ([#223](https://github.com/woodnx/iQbe/issues/223)) ([1dedbef](https://github.com/woodnx/iQbe/commit/1dedbef272fe65e19719adfeb434e987ea20465b))

## [4.0.5](https://github.com/woodnx/iQbe/compare/v4.0.4...v4.0.5) (2025-04-05)


### Bug Fixes

* Throws CORS error when production. ([#219](https://github.com/woodnx/iQbe/issues/219)) ([61e4f39](https://github.com/woodnx/iQbe/commit/61e4f3932a4e0a8d825326f981b75c4ace7ae6d6)), closes [#218](https://github.com/woodnx/iQbe/issues/218)

## [4.0.4](https://github.com/woodnx/iQbe/compare/v4.0.3...v4.0.4) (2025-04-05)


### Bug Fixes

* Not working `/welcome` page ([#216](https://github.com/woodnx/iQbe/issues/216)) ([d3d3b48](https://github.com/woodnx/iQbe/commit/d3d3b48f1530d27c9d348ded507660bc3f9d957f)), closes [#215](https://github.com/woodnx/iQbe/issues/215)

## [4.0.3](https://github.com/woodnx/iQbe/compare/v4.0.2...v4.0.3) (2025-04-04)


### Bug Fixes

* Suppot docker deploy ([#213](https://github.com/woodnx/iQbe/issues/213)) ([cee524b](https://github.com/woodnx/iQbe/commit/cee524b0fa49ecc33634c2f4e314ea2070f563b8))

## [4.0.2](https://github.com/woodnx/iQbe/compare/v4.0.1...v4.0.2) (2025-04-02)


### Bug Fixes

* build using docker ([#211](https://github.com/woodnx/iQbe/issues/211)) ([0056b52](https://github.com/woodnx/iQbe/commit/0056b52d0cda1b54a46e46b4ac72fe714df61b61))

## [4.0.1](https://github.com/woodnx/iQbe/compare/v4.0.0...v4.0.1) (2025-04-02)


### Bug Fixes

* build with docker ([#209](https://github.com/woodnx/iQbe/issues/209)) ([cd2fb68](https://github.com/woodnx/iQbe/commit/cd2fb68378d0c7f378127f5487386310bd8305cf)), closes [#208](https://github.com/woodnx/iQbe/issues/208)

## [4.0.0](https://github.com/woodnx/iQbe/compare/v3.8.0...v4.0.0) (2025-01-01)


### ⚠ BREAKING CHANGES

* APIのレスポンスを変更 ([#178](https://github.com/woodnx/iQbe/issues/178))

### Features

* **backend:** APIの権限による制限をしっかりする  ([#180](https://github.com/woodnx/iQbe/issues/180)) ([c65841a](https://github.com/woodnx/iQbe/commit/c65841a32caa5ddf2d50cd7b9548fcd7aa0bd258)), closes [#153](https://github.com/woodnx/iQbe/issues/153)
* **backend:** question に全文検索を設定する  ([#194](https://github.com/woodnx/iQbe/issues/194)) ([7023dba](https://github.com/woodnx/iQbe/commit/7023dba61109c78cef7aca54779749e5efd4432e)), closes [#186](https://github.com/woodnx/iQbe/issues/186)
* **backend:** validatorの導入 ([#187](https://github.com/woodnx/iQbe/issues/187)) ([ef68e25](https://github.com/woodnx/iQbe/commit/ef68e255bdd83903cc5b93abf3bd4109b6aed06c)), closes [#158](https://github.com/woodnx/iQbe/issues/158)
* **backend:** 公開クイズの作成の制限 ([#189](https://github.com/woodnx/iQbe/issues/189)) ([6f5bc78](https://github.com/woodnx/iQbe/commit/6f5bc78810e3184c4fa20a1d61396f7a52fde0c0)), closes [#161](https://github.com/woodnx/iQbe/issues/161)
* **frontend:** notificationの追加 ([#157](https://github.com/woodnx/iQbe/issues/157)) ([a372a80](https://github.com/woodnx/iQbe/commit/a372a80c19f7507d3541e28bcbdbccd14a2c3998))
* **frontend:** クイズの詳細を表示 ([#181](https://github.com/woodnx/iQbe/issues/181)) ([b6a7aac](https://github.com/woodnx/iQbe/commit/b6a7aaca949408f015cb0e2fef3fa3d9acbc1900)), closes [#175](https://github.com/woodnx/iQbe/issues/175)
* **frontend:** 問題集からクイズを閲覧できるように変更 ([#198](https://github.com/woodnx/iQbe/issues/198)) ([b155b44](https://github.com/woodnx/iQbe/commit/b155b443499aaeb9fb0d40db463a2802f23ef40a)), closes [#197](https://github.com/woodnx/iQbe/issues/197)
* **frontend:** 問題集の編集機能  ([#202](https://github.com/woodnx/iQbe/issues/202)) ([1487080](https://github.com/woodnx/iQbe/commit/14870804d3e9fcb1cfd534c5bbf2312636153e2b)), closes [#199](https://github.com/woodnx/iQbe/issues/199)
* カテゴリーのプリセットによる追加 ([#150](https://github.com/woodnx/iQbe/issues/150)) ([a641e30](https://github.com/woodnx/iQbe/commit/a641e308e55be5793b84b9496586c4e03180990b))
* クイズの削除機能 ([#164](https://github.com/woodnx/iQbe/issues/164)) ([9e63d66](https://github.com/woodnx/iQbe/commit/9e63d66b93112a5a61c66df101fcdfec0b9ffde8)), closes [#160](https://github.com/woodnx/iQbe/issues/160)
* ジャンル編集機能 ([#147](https://github.com/woodnx/iQbe/issues/147)) ([752ddfa](https://github.com/woodnx/iQbe/commit/752ddfa23f01b9ef3ec2801f698b0894a74f2d17)), closes [#143](https://github.com/woodnx/iQbe/issues/143)
* タグとジャンルによる絞り込み機能 ([#174](https://github.com/woodnx/iQbe/issues/174)) ([3ace25a](https://github.com/woodnx/iQbe/commit/3ace25a04f7fb8d356ca333640058d53b850cf39)), closes [#146](https://github.com/woodnx/iQbe/issues/146)
* トップページの刷新 ([#200](https://github.com/woodnx/iQbe/issues/200)) ([7c1c0ee](https://github.com/woodnx/iQbe/commit/7c1c0ee48912d07be3c9f264a30094ba40e05188))
* 招待コードの作成  ([#183](https://github.com/woodnx/iQbe/issues/183)) ([2ef3481](https://github.com/woodnx/iQbe/commit/2ef34814e59062c06cb4b2e1705d657cbbbe52d2)), closes [#179](https://github.com/woodnx/iQbe/issues/179)


### Bug Fixes

* **backend:** クイズの編集ができない問題を修正 ([#162](https://github.com/woodnx/iQbe/issues/162)) ([f962b06](https://github.com/woodnx/iQbe/commit/f962b0612d49cd5dbf72a6492900c935e38ec2e0)), closes [#156](https://github.com/woodnx/iQbe/issues/156)
* build時に画像が失われる問題を修正 ([#190](https://github.com/woodnx/iQbe/issues/190)) ([924a74b](https://github.com/woodnx/iQbe/commit/924a74b16f334b14e7e9ff86e41be251844d013e)), closes [#188](https://github.com/woodnx/iQbe/issues/188)
* **frontend:** iOSでのinputのフォーカス時に勝手にズームインされる ([#192](https://github.com/woodnx/iQbe/issues/192)) ([3dd71b9](https://github.com/woodnx/iQbe/commit/3dd71b9f7502f7be06c6ff9c2b53b7442fdffc6a)), closes [#61](https://github.com/woodnx/iQbe/issues/61)
* **frontend:** Practiceにおいて、FilteringのCloseボタンを押すと開始されない問題 を修正 ([#193](https://github.com/woodnx/iQbe/issues/193)) ([3e767e4](https://github.com/woodnx/iQbe/commit/3e767e4d38719c687d3bdea40d3810a01031a6dc)), closes [#182](https://github.com/woodnx/iQbe/issues/182)
* npm run build でエラーが吐かれる問題  1 ([#152](https://github.com/woodnx/iQbe/issues/152)) ([9a46369](https://github.com/woodnx/iQbe/commit/9a4636909290e16520f9389282b0bd5f3de90067)), closes [#15](https://github.com/woodnx/iQbe/issues/15)
* Quizのcategoryが編集できない問題を修正 ([#176](https://github.com/woodnx/iQbe/issues/176)) ([504e27d](https://github.com/woodnx/iQbe/commit/504e27d523ae94f3735ed8392359a35275e5d5cd)), closes [#167](https://github.com/woodnx/iQbe/issues/167)
* Routerのアクセス制限をつける ([#201](https://github.com/woodnx/iQbe/issues/201)) ([7f6a63c](https://github.com/woodnx/iQbe/commit/7f6a63c0ea8bd75363fb77ad88d9d158b62dd515)), closes [#196](https://github.com/woodnx/iQbe/issues/196)
* too large errorが出ないように，パースするjsonのファイル制限を5mbまで拡張 ([#191](https://github.com/woodnx/iQbe/issues/191)) ([3f14609](https://github.com/woodnx/iQbe/commit/3f14609e759cc608e554312880ea2a1587e878f5)), closes [#134](https://github.com/woodnx/iQbe/issues/134)
* workbookによる絞り込みができない  ([#177](https://github.com/woodnx/iQbe/issues/177)) ([f24c319](https://github.com/woodnx/iQbe/commit/f24c319f3c7ec0e29ea90b9014ae5f0ded525312)), closes [#173](https://github.com/woodnx/iQbe/issues/173)
* 正しく絞り込みできない問題を修正 ([#166](https://github.com/woodnx/iQbe/issues/166)) ([def9a8f](https://github.com/woodnx/iQbe/commit/def9a8f1b65266f117a19e9ebb48dd1e3d09e46e)), closes [#154](https://github.com/woodnx/iQbe/issues/154)


### Code Refactoring

* APIのレスポンスを変更 ([#178](https://github.com/woodnx/iQbe/issues/178)) ([4dec468](https://github.com/woodnx/iQbe/commit/4dec4680e6142bc582aa86aca9cd02a0b616967c)), closes [#172](https://github.com/woodnx/iQbe/issues/172)

## [3.8.0](https://github.com/woodnx/iQbe/compare/v3.7.0...v3.8.0) (2024-11-10)


### Features

* タグの編集・追加・削除のフロントエンド実装  ([#127](https://github.com/woodnx/iQbe/issues/127)) ([573b9b0](https://github.com/woodnx/iQbe/commit/573b9b0e03ca0e0c93f9b1d885efe5815e456595)), closes [#126](https://github.com/woodnx/iQbe/issues/126)
* タグの追加，編集を行えるようにした ([#136](https://github.com/woodnx/iQbe/issues/136)) ([aad7f57](https://github.com/woodnx/iQbe/commit/aad7f57ae425bcd2b63a160b590f78c6a2c04ac4))


### Bug Fixes

* **backend:** MariaDBからMySQLにDBコンテナを変更 ([#132](https://github.com/woodnx/iQbe/issues/132)) ([3920df1](https://github.com/woodnx/iQbe/commit/3920df1e531546f05d9b3dbac3a81d9ff087eb46))
* Welcomeページに関する問題を修正 ([#131](https://github.com/woodnx/iQbe/issues/131)) ([3dba744](https://github.com/woodnx/iQbe/commit/3dba744872d13b82c241ecab733cc270df9195bf))

## [3.7.0](https://github.com/woodnx/iQbe/compare/v3.6.0...v3.7.0) (2024-09-28)


### Features

* usernameを入力するときにdebounceを設ける ([#123](https://github.com/woodnx/iQbe/issues/123)) ([5f07fcf](https://github.com/woodnx/iQbe/commit/5f07fcf6976e93ee8190648067fc328445e739be)), closes [#58](https://github.com/woodnx/iQbe/issues/58)

## [3.6.0](https://github.com/woodnx/iQbe/compare/v3.5.0...v3.6.0) (2024-09-24)


### Features

* **backend:** Add photoUrl property to User domain ([#119](https://github.com/woodnx/iQbe/issues/119)) ([69f92c9](https://github.com/woodnx/iQbe/commit/69f92c90261864276d4e79f8132d75fce37b6b93))
* プロフィール画像の編集 ([#120](https://github.com/woodnx/iQbe/issues/120)) ([f66cebb](https://github.com/woodnx/iQbe/commit/f66cebba37893ab2cba840d665b38dc97cac5c19)), closes [#118](https://github.com/woodnx/iQbe/issues/118)

## [3.5.0](https://github.com/woodnx/iQbe/compare/v3.4.0...v3.5.0) (2024-09-19)


### Features

* Add user settings ([#116](https://github.com/woodnx/iQbe/issues/116)) ([b46b436](https://github.com/woodnx/iQbe/commit/b46b4366080532b37bfee8663ca01ffa116129cd)), closes [#50](https://github.com/woodnx/iQbe/issues/50)

## [3.3.0](https://github.com/woodnx/iQbe/compare/v3.2.0...v3.3.0) (2024-09-09)


### Features

* Add ability to add multiple quizzes ([#91](https://github.com/woodnx/iQbe/issues/91)) ([c63ca0c](https://github.com/woodnx/iQbe/commit/c63ca0c898363fa8a85d6977c3c0eea558acf369)), closes [#90](https://github.com/woodnx/iQbe/issues/90)
* **backend:** Add tag info to quiz ([#84](https://github.com/woodnx/iQbe/issues/84)) ([2ba2f56](https://github.com/woodnx/iQbe/commit/2ba2f56653d30d064f35d6eb96fbbcbd450332dc))
* Quiz Import from CSV file ([#89](https://github.com/woodnx/iQbe/issues/89)) ([fcb194e](https://github.com/woodnx/iQbe/commit/fcb194ec59545443f3bf9d023ff69864a9cf9aa4))


### Bug Fixes

* **frontend:** problems that start automatically in practice ([#94](https://github.com/woodnx/iQbe/issues/94)) ([ce7f8b0](https://github.com/woodnx/iQbe/commit/ce7f8b0416d1e963c17513988685143cfd1f1e79)), closes [#92](https://github.com/woodnx/iQbe/issues/92)

## [3.2.0](https://github.com/woodnx/iQbe/compare/v3.1.0...v3.2.0) (2024-08-20)


### Features

* **backend:** Add tag feature ([#79](https://github.com/woodnx/iQbe/issues/79)) ([bcc9144](https://github.com/woodnx/iQbe/commit/bcc9144668e29593aa0fa128f260e92da86f5fc1))

## [3.1.0](https://github.com/woodnx/iQbe/compare/v3.0.0...v3.1.0) (2024-08-11)


### Features

* Add permission to user ([#74](https://github.com/woodnx/iQbe/issues/74)) ([1998164](https://github.com/woodnx/iQbe/commit/1998164abda58cd04c1158d25160a865d32ec628))

## [3.0.0](https://github.com/woodnx/iQbe/compare/v2.2.1...v3.0.0) (2024-08-08)


### ⚠ BREAKING CHANGES

* **api:** !

### Features

* **api:** @api/typesでのオプショナルなプロパティに対してNullableを追加 ([c3b717f](https://github.com/woodnx/iQbe/commit/c3b717f386d4cf72260cd54c59fa02067dfaab0a))
* **api:** auth/tokenの追加 ([88fa9ec](https://github.com/woodnx/iQbe/commit/88fa9ec596cca60ad8cebcc02be9e927f727788f))
* **api:** Create package: api ([e3c7249](https://github.com/woodnx/iQbe/commit/e3c72493605fa139e8f810d023187964e991b386))
* **backend:** Add script setting unique id ([1749806](https://github.com/woodnx/iQbe/commit/17498063a0787793c0b90cfab957fd5f99d987bb))
* **backend:** Add user exsitence check ([f30c1fe](https://github.com/woodnx/iQbe/commit/f30c1fef5b350808b4419fcf62218bb7db9fd294))
* **backend:** OpenAPI定義に従ったAPIに変更 ([feefe1b](https://github.com/woodnx/iQbe/commit/feefe1bb96b7f6cb7378372c42ee7bf59add9ced))
* **backend:** quizzesテーブルにcategoryおよびsub_categoryカラムを追加 ([5fc9ea6](https://github.com/woodnx/iQbe/commit/5fc9ea60dbf540841e2165e989a6cd9abeefa7c0))
* **backend:** 各種パッケージの追加 ([b8b0f53](https://github.com/woodnx/iQbe/commit/b8b0f538e0c45ee6cce15b0bcc323b3538c86997))
* **frontend:** Add welcome page ([8b7a826](https://github.com/woodnx/iQbe/commit/8b7a82651ab7aa92f64c0b877b97062251720608))
* **frontend:** aspidaに対応 ([cb96826](https://github.com/woodnx/iQbe/commit/cb96826fe44a947b8a08daad5101684cfc6199ec))
* **frontend:** change font to Note Sans JP ([ebb3474](https://github.com/woodnx/iQbe/commit/ebb3474c8713afbee665c46c2de5767b5f00ff11))
* **frontend:** postメソッドをaspidaに対応 ([3a23115](https://github.com/woodnx/iQbe/commit/3a23115cfd6c27c655f9fcb5800b13f80c11cc31))
* support qid ([6e10d83](https://github.com/woodnx/iQbe/commit/6e10d835f0a4194481bb6295cf214869ec1db684))
* エイリアスの追加とnpm run apiの変更 ([38444e4](https://github.com/woodnx/iQbe/commit/38444e4701c9d8c4f288e4b7d576d375ebcfe57e))


### Bug Fixes

* **api:** backendから参照する際にエラーになってしまう問題を修正 ([4c414e8](https://github.com/woodnx/iQbe/commit/4c414e858c0e1e4ca9bf281dd1c37d952e29dcb5))
* **api:** optinalな値に対してundefinedを追加 ([213c350](https://github.com/woodnx/iQbe/commit/213c3501754892889f835c15f2bdca1b43ffcbd7))
* **api:** QuizスキーマのregisteredMylistsの型が指定されていなかった問題を修正 ([88285cc](https://github.com/woodnx/iQbe/commit/88285cce71eb79c31458bd73fa70c070a786281c))
* **api:** いろいろ修正 ([708c708](https://github.com/woodnx/iQbe/commit/708c7087efdd1a32fe809837c3fcbc67e96bd4bf))
* **api:** キャメルケースだったところをスネークケースに変更 ([9d1aabf](https://github.com/woodnx/iQbe/commit/9d1aabf0d4c479ac510c2070583d8bcffbf0bf44))
* **api:** スキーマ定義や型の修正 ([7c44026](https://github.com/woodnx/iQbe/commit/7c44026511d5942ae420d5bf30fc7f4bd8bb0e2a))
* **api:** そぐわないAPI定義の修正 ([5ccc396](https://github.com/woodnx/iQbe/commit/5ccc396a9fa8182a81dc751f1f33aee738ce5f83))
* **api:** パッケージをバンドリングするように変更 ([f056df4](https://github.com/woodnx/iQbe/commit/f056df41f1c58031b49d287f7a9e7d8431cc0f53))
* **api:** 不自然なAPI定義を修正 ([7dd2c6f](https://github.com/woodnx/iQbe/commit/7dd2c6fd85c707c5cd6a191569fe7f94052199a1))
* **backend:** fix typo ([8dcd781](https://github.com/woodnx/iQbe/commit/8dcd781687e57f14fc90924125d9a1af0feb3bff))
* **frontend:** backendの変更に関わる調整 ([12c9b54](https://github.com/woodnx/iQbe/commit/12c9b540270d491ce73c2fb75f285bfc32820784))
* **frontend:** CSSを適用 ([5408f7b](https://github.com/woodnx/iQbe/commit/5408f7b1de64eab5feb2a1c0bd822aa55727b0eb))
* **frontend:** Fix deprecated props ([185a9af](https://github.com/woodnx/iQbe/commit/185a9af970f6f9f578c25b01e8a33dd650f60284))
* **frontend:** マイリストや問題集の名前を変える際，モーダルが閉じてしまう問題を修正 ([5269bd2](https://github.com/woodnx/iQbe/commit/5269bd267fc76b7ab8679c49aa579b39140cc42a))

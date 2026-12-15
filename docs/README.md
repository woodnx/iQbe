# ドキュメント目次

iQbe の設計と機能の説明への入口です。本文はリンク先に置き、ここには重複させません。置き場所の決まりは [AGENTS.md](../AGENTS.md) の「ドキュメントの運用」を参照してください。用語は [GLOSSARY](../GLOSSARY.md) に従います。

## 機能

- [個人設定](features/preferences.md)：シンキングタイムの秒数・1 回の演習の問題数・間違えた問題の再表示

## 設計判断（ADR）

- [0001 当日の完了と長期的な学習状態を分離する](decisions/0001-daily-completion-and-retention.md)
- [0002 押し位置の集計対象を日別初回解答で識別する](decisions/0002-first-attempt-per-day.md)
- [0003 学習ステップの分数を利用者ごとに設定し、解答ごとに記録する](decisions/0003-learning-step-per-user.md)
- [0004 演習で間違えた問題を、進行中の今日の復習セッションに加える](decisions/0004-add-practice-mistakes-to-review-session.md)

## 作業中の計画

- [スマート復習（#315）](plans/smart-reviews.md)

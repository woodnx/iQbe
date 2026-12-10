-- 解き直しの時刻は user_quiz_states.next_review_at から読むため、使っていない列を削除する。
ALTER TABLE `review_session_items` DROP COLUMN `retry_due_at`;

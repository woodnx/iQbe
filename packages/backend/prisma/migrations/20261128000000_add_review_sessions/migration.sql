-- AlterTable
ALTER TABLE `histories` ADD COLUMN `review_session_item_id` BIGINT UNSIGNED NULL;

-- CreateTable
CREATE TABLE `review_sessions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `study_date` DATE NOT NULL,
    `due_before` DATETIME(0) NOT NULL,
    `created_at` DATETIME(0) NOT NULL,
    `completed_at` DATETIME(0) NULL,
    `active_user_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `review_sessions_active_user_id_key`(`active_user_id`),
    INDEX `review_sessions_user_id_created_at_idx`(`user_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `review_session_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `session_id` BIGINT UNSIGNED NOT NULL,
    `quiz_id` BIGINT UNSIGNED NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `due_at` DATETIME(0) NOT NULL,
    `last_answered_at` DATETIME(0) NULL,
    `retry_due_at` DATETIME(0) NULL,
    `completed_at` DATETIME(0) NULL,

    INDEX `review_session_items_quiz_id_idx`(`quiz_id`),
    UNIQUE INDEX `review_session_items_session_id_position_key`(`session_id`, `position`),
    UNIQUE INDEX `review_session_items_session_id_quiz_id_key`(`session_id`, `quiz_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `histories_review_session_item_id_idx` ON `histories`(`review_session_item_id`);

-- AddForeignKey
ALTER TABLE `histories` ADD CONSTRAINT `histories_review_session_item_id_fkey` FOREIGN KEY (`review_session_item_id`) REFERENCES `review_session_items`(`id`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `review_sessions` ADD CONSTRAINT `review_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `review_session_items` ADD CONSTRAINT `review_session_items_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `review_sessions`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `review_session_items` ADD CONSTRAINT `review_session_items_quiz_id_fkey` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE SET NULL ON UPDATE RESTRICT;


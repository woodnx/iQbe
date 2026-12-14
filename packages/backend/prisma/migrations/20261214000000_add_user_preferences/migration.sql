-- CreateTable
CREATE TABLE `user_preferences` (
    `user_id` BIGINT UNSIGNED NOT NULL,
    `thinking_countdown_seconds` INTEGER UNSIGNED NOT NULL,
    `practice_quiz_count` INTEGER UNSIGNED NOT NULL,
    `learning_step_minutes` INTEGER UNSIGNED NOT NULL,
    `created` DATETIME(0) NOT NULL,
    `modified` DATETIME(0) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_preferences` ADD CONSTRAINT `user_preferences_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;


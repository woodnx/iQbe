-- CreateTable
CREATE TABLE `quiz_images` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `image_id` VARCHAR(64) NOT NULL,
    `quiz_id` BIGINT UNSIGNED NOT NULL,
    `role` VARCHAR(16) NOT NULL,
    `position` INTEGER UNSIGNED NOT NULL,
    `file_name` VARCHAR(128) NOT NULL,
    `mime_type` VARCHAR(64) NOT NULL,
    `created` DATETIME(0) NOT NULL,

    UNIQUE INDEX `quiz_images_image_id_key`(`image_id`),
    INDEX `quiz_images_quiz_id_role_position_idx`(`quiz_id`, `role`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `quiz_images` ADD CONSTRAINT `quiz_images_quiz_id_fkey` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;


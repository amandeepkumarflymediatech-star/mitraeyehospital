-- Mitra Eye Hospital & LASIK Laser Centre - MySQL 8.0 Schema
-- Character set utf8mb4 ensures full support for English, Hindi, and Punjabi content/slugs.

CREATE DATABASE IF NOT EXISTS `mitraeyehospital`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `mitraeyehospital`;

CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_type` ENUM('booking', 'contact') NOT NULL DEFAULT 'contact',
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `email` VARCHAR(255) NULL,
  `doctor` VARCHAR(255) NULL,
  `service` VARCHAR(255) NULL,
  `preferred_date` VARCHAR(50) NULL,
  `preferred_time` VARCHAR(50) NULL,
  `message` TEXT NULL,
  `source_page` VARCHAR(255) NULL,
  `mail_sent` TINYINT(1) NOT NULL DEFAULT 0,
  `mail_message_id` VARCHAR(255) NULL,
  `status` ENUM('new', 'contacted', 'confirmed', 'closed') NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_inquiries_phone` (`phone`),
  INDEX `idx_inquiries_status_created` (`status`, `created_at`),
  INDEX `idx_inquiries_type_created` (`request_type`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `route_path` VARCHAR(512) NOT NULL,
  `decoded_path` VARCHAR(512) NOT NULL,
  `category` VARCHAR(50) NOT NULL DEFAULT 'primary',
  `status_code` SMALLINT UNSIGNED NOT NULL DEFAULT 200,
  `title` VARCHAR(512) NOT NULL,
  `meta_description` TEXT NULL,
  `meta_keywords` TEXT NULL,
  `canonical_url` VARCHAR(512) NULL,
  `open_graph` JSON NULL,
  `twitter_meta` JSON NULL,
  `json_ld` JSON NULL,
  `headings` JSON NULL,
  `faqs` JSON NULL,
  `main_html` LONGTEXT NOT NULL,
  `markdown` LONGTEXT NULL,
  `plain_text` LONGTEXT NULL,
  `word_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `sitemap_meta` JSON NULL,
  `media_meta` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pages_route_path` (`route_path`),
  INDEX `idx_pages_category` (`category`),
  INDEX `idx_pages_decoded_path` (`decoded_path`(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `media_assets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `original_url` VARCHAR(768) NOT NULL,
  `local_path` VARCHAR(512) NOT NULL,
  `content_type` VARCHAR(128) NULL,
  `bytes` INT UNSIGNED NOT NULL DEFAULT 0,
  `ok` TINYINT(1) NOT NULL DEFAULT 1,
  `referenced_by` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_media_original_url` (`original_url`),
  INDEX `idx_media_local_path` (`local_path`(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(128) NOT NULL,
  `setting_value` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `question` VARCHAR(512) NOT NULL,
  `answer_html` TEXT NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'General',
  `show_on_home` TINYINT(1) NOT NULL DEFAULT 1,
  `show_on_faqs_page` TINYINT(1) NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_faqs_active_order` (`is_active`, `sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

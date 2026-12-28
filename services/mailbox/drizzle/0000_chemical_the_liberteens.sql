CREATE TABLE `accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`lms_user_id` varchar(191) NOT NULL,
	`email` varchar(320) NOT NULL,
	`display_name` varchar(191),
	`imap_host` varchar(255) NOT NULL,
	`imap_port` int NOT NULL,
	`imap_security` enum('SSL_TLS','STARTTLS','NONE') NOT NULL,
	`smtp_host` varchar(255) NOT NULL,
	`smtp_port` int NOT NULL,
	`smtp_security` enum('SSL_TLS','STARTTLS','NONE') NOT NULL,
	`username` varchar(320) NOT NULL,
	`credentials_enc` text NOT NULL,
	`status` enum('active','reauth_needed') NOT NULL DEFAULT 'active',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `folders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`path` varchar(500) NOT NULL,
	`display_name` varchar(191) NOT NULL,
	`last_seen_uid` bigint NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `folders_id` PRIMARY KEY(`id`),
	CONSTRAINT `folders_account_path_uq` UNIQUE(`account_id`,`path`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`folder_id` int NOT NULL,
	`uid` bigint NOT NULL,
	`from_address` varchar(320) NOT NULL,
	`from_name` varchar(191),
	`subject` text,
	`message_date` datetime,
	`flags` json,
	`snippet` text,
	`has_attachments` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `messages_id` PRIMARY KEY(`id`),
	CONSTRAINT `messages_folder_uid_uq` UNIQUE(`folder_id`,`uid`)
);
--> statement-breakpoint
ALTER TABLE `folders` ADD CONSTRAINT `folders_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `messages` ADD CONSTRAINT `messages_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `messages` ADD CONSTRAINT `messages_folder_id_folders_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `folders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `accounts_lms_user_id_idx` ON `accounts` (`lms_user_id`);
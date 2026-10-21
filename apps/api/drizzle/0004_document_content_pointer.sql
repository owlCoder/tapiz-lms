ALTER TABLE `documents` ADD `content_file_id` varchar(64);--> statement-breakpoint
ALTER TABLE `documents` ADD `content_scope` varchar(255);--> statement-breakpoint
ALTER TABLE `documents` ADD `content_version` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `documents` ADD `content_bytes` int;--> statement-breakpoint
CREATE INDEX `idx_documents_content_file` ON `documents` (`content_file_id`);
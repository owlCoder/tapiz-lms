CREATE TABLE `storage_audit_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`actor` varchar(64) NOT NULL,
	`action` varchar(64) NOT NULL,
	`scope` varchar(255),
	`file_id` char(36),
	`detail` json NOT NULL,
	CONSTRAINT `storage_audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storage_file_type_policies` (
	`scope_prefix` varchar(255) NOT NULL,
	`allowed_ext` json NOT NULL,
	`allowed_mime` json NOT NULL,
	`set_by` varchar(64) NOT NULL,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_file_type_policies_scope_prefix` PRIMARY KEY(`scope_prefix`)
);
--> statement-breakpoint
CREATE TABLE `storage_files` (
	`id` char(36) NOT NULL,
	`object_id` char(36) NOT NULL,
	`scope` varchar(255) NOT NULL,
	`folder_path` varchar(255) NOT NULL DEFAULT '',
	`name` varchar(255) NOT NULL,
	`mime_type` varchar(255) NOT NULL,
	`size_bytes` bigint NOT NULL,
	`visibility` varchar(8) NOT NULL,
	`created_by` varchar(64) NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storage_limits` (
	`id` int NOT NULL,
	`storage_bytes_limit` bigint NOT NULL,
	`class_a_ops_limit` bigint NOT NULL,
	`class_b_ops_limit` bigint NOT NULL,
	`soft_threshold_pct` int NOT NULL DEFAULT 90,
	`set_by` varchar(64) NOT NULL,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_limits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storage_objects` (
	`id` char(36) NOT NULL,
	`sha256` char(64) NOT NULL,
	`storage_key` varchar(255) NOT NULL,
	`size_bytes` bigint NOT NULL,
	`ref_count` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_objects_id` PRIMARY KEY(`id`),
	CONSTRAINT `storage_objects_sha256_unique` UNIQUE(`sha256`)
);
--> statement-breakpoint
CREATE TABLE `storage_operations` (
	`period` char(7) NOT NULL,
	`class_a_ops` bigint NOT NULL DEFAULT 0,
	`class_b_ops` bigint NOT NULL DEFAULT 0,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_operations_period` PRIMARY KEY(`period`)
);
--> statement-breakpoint
CREATE TABLE `storage_quotas` (
	`scope` varchar(255) NOT NULL,
	`limit_bytes` bigint NOT NULL,
	`soft_threshold_pct` int NOT NULL DEFAULT 80,
	`set_by` varchar(64) NOT NULL,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_quotas_scope` PRIMARY KEY(`scope`)
);
--> statement-breakpoint
ALTER TABLE `storage_files` ADD CONSTRAINT `storage_files_object_id_storage_objects_id_fk` FOREIGN KEY (`object_id`) REFERENCES `storage_objects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_storage_audit_created` ON `storage_audit_log` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `idx_storage_files_scope` ON `storage_files` (`scope`,`folder_path`);--> statement-breakpoint
CREATE INDEX `idx_storage_files_created` ON `storage_files` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `idx_storage_files_object` ON `storage_files` (`object_id`);
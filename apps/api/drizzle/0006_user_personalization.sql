CREATE TABLE `user_personalization` (
	`user_id` int NOT NULL,
	`user_role` varchar(16) NOT NULL,
	`pinned_pages` json,
	`home_layout` json,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `pk_user_personalization` PRIMARY KEY(`user_role`,`user_id`),
	CONSTRAINT `user_personalization_role_check` CHECK(`user_personalization`.`user_role` IN ('student', 'assistant', 'faculty_manager', 'super_admin'))
);

CREATE TABLE `assistants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`passwordHash` longtext NOT NULL,
	`firstName` varchar(100) NOT NULL,
	`lastName` varchar(100) NOT NULL DEFAULT '',
	`isActive` boolean NOT NULL DEFAULT true,
	`lastLoginAt` datetime(6),
	`twoFactorEnabled` boolean NOT NULL DEFAULT false,
	`twoFactorMethod` varchar(10) NOT NULL DEFAULT 'email',
	`totpSecret` longtext,
	`totpRecoveryCodes` longtext,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`universityId` int,
	`facultyId` int,
	`departmentId` int,
	`chairId` int,
	`sessionSummaryEmailEnabled` boolean NOT NULL DEFAULT true,
	`weeklyDigestEmailEnabled` boolean NOT NULL DEFAULT false,
	`digestCadence` varchar(10) NOT NULL DEFAULT 'off',
	CONSTRAINT `assistants_id` PRIMARY KEY(`id`),
	CONSTRAINT `assistants_email_unique` UNIQUE(`email`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_managers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`password_hash` longtext NOT NULL,
	`first_name` longtext NOT NULL,
	`last_name` longtext NOT NULL,
	`two_factor_enabled` boolean DEFAULT true,
	`two_factor_method` longtext DEFAULT ('totp'),
	`totp_secret` longtext,
	`totp_recovery_codes` longtext,
	`last_login_at` datetime(6),
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `faculty_managers_id` PRIMARY KEY(`id`),
	CONSTRAINT `faculty_managers_email_unique` UNIQUE(`email`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `login_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`role` varchar(20) NOT NULL,
	`ip_prefix` varchar(45),
	`device` varchar(120),
	`method` varchar(20) NOT NULL,
	`is_new_device` boolean NOT NULL DEFAULT false,
	`notified_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `login_events_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jti` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`role` varchar(20) NOT NULL,
	`family_id` varchar(36) NOT NULL,
	`client_name` varchar(120),
	`family_created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`replaced_by` varchar(64),
	`used_at` datetime(6),
	`revoked_at` datetime(6),
	`expires_at` datetime(6) NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`last_seen_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `refresh_tokens_jti_unique` UNIQUE(`jti`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `students` (
	`id` int AUTO_INCREMENT NOT NULL,
	`smer` varchar(10) NOT NULL DEFAULT 'PR',
	`indexNumber` int NOT NULL,
	`enrollmentYear` int NOT NULL,
	`lastName` varchar(100) NOT NULL,
	`firstName` varchar(100) NOT NULL,
	`email` varchar(320) NOT NULL,
	`passwordHash` longtext NOT NULL,
	`grupa` smallint,
	`isActive` boolean NOT NULL DEFAULT true,
	`isApproved` boolean NOT NULL DEFAULT false,
	`twoFactorEnabled` boolean NOT NULL DEFAULT false,
	`twoFactorMethod` varchar(10) NOT NULL DEFAULT 'email',
	`totpSecret` longtext,
	`totpRecoveryCodes` longtext,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`universityId` int,
	`facultyId` int,
	`allowDuplicateIndex` boolean NOT NULL DEFAULT false,
	`enrollment_unique_guard` int GENERATED ALWAYS AS (IF(allowDuplicateIndex = 0, 1, NULL)) VIRTUAL,
	`notifications_snoozed_until` datetime(6),
	`digestCadence` varchar(10) NOT NULL DEFAULT 'off',
	CONSTRAINT `students_id` PRIMARY KEY(`id`),
	CONSTRAINT `students_email_unique` UNIQUE(`email`),
	CONSTRAINT `unique_student_enrollment` UNIQUE(`smer`,`indexNumber`,`enrollmentYear`,`enrollment_unique_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `super_admins` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`password_hash` longtext NOT NULL,
	`first_name` longtext NOT NULL,
	`last_name` longtext NOT NULL,
	`two_factor_enabled` boolean DEFAULT true,
	`two_factor_method` longtext DEFAULT ('totp'),
	`totp_secret` longtext,
	`totp_recovery_codes` longtext,
	`last_login_at` datetime(6),
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `super_admins_id` PRIMARY KEY(`id`),
	CONSTRAINT `super_admins_email_unique` UNIQUE(`email`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `webauthn_credentials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`role` varchar(20) NOT NULL,
	`credential_id` varchar(768) NOT NULL,
	`public_key` longtext NOT NULL,
	`counter` bigint NOT NULL DEFAULT 0,
	`aaguid` varchar(36),
	`label` varchar(100) NOT NULL,
	`device_type` varchar(32),
	`backed_up` boolean NOT NULL DEFAULT false,
	`transports` longtext,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`last_used_at` datetime(6),
	CONSTRAINT `webauthn_credentials_id` PRIMARY KEY(`id`),
	CONSTRAINT `webauthn_credentials_credential_id_unique` UNIQUE(`credential_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `chairs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`department_id` int NOT NULL,
	`name` longtext NOT NULL,
	`short_name` longtext,
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `chairs_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `departments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` longtext NOT NULL,
	`short_name` longtext,
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `departments_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculties` (
	`id` int AUTO_INCREMENT NOT NULL,
	`university_id` int NOT NULL,
	`name` longtext NOT NULL,
	`short_name` longtext NOT NULL,
	`city` longtext,
	`contact_email` longtext,
	`website` longtext,
	`plan` longtext NOT NULL DEFAULT ('starter'),
	`license_active` boolean DEFAULT false,
	`license_id` int,
	`license_expires_at` datetime(6),
	`license_updated_at` datetime(6),
	`is_active` boolean DEFAULT true,
	`logo_url` longtext,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	`byos_storage_enabled` boolean DEFAULT false,
	`byos_storage_provider_id` longtext,
	CONSTRAINT `faculties_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `study_programs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` longtext NOT NULL,
	`short_name` varchar(20) NOT NULL,
	`full_name` longtext,
	`english_name` longtext,
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `study_programs_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `universities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` longtext NOT NULL,
	`short_name` longtext NOT NULL,
	`city` longtext,
	`country` longtext DEFAULT ('Serbia'),
	`contact_email` longtext,
	`website` longtext,
	`plan` longtext NOT NULL DEFAULT ('starter'),
	`license_active` boolean DEFAULT false,
	`license_id` int,
	`license_expires_at` datetime(6),
	`license_updated_at` datetime(6),
	`is_active` boolean DEFAULT true,
	`created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
	`byos_storage_enabled` boolean DEFAULT false,
	`byos_storage_provider_id` longtext,
	`notification_retention_months` int,
	`activity_log_retention_months` int,
	`audit_log_retention_months` int,
	`office_hours_retention_months` int,
	`quiz_attempt_payload_retention_months` int,
	CONSTRAINT `universities_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionNumber` int NOT NULL,
	`qrToken` varchar(255) NOT NULL,
	`qrExpiresAt` datetime(6) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`sessionType` varchar(50) NOT NULL DEFAULT 'Računarske vežbe',
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`lastOpenedAt` datetime(6),
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_qrToken_unique` UNIQUE(`qrToken`),
	CONSTRAINT `uq_sessions_subject_assistant_number_type` UNIQUE(`subject_id`,`assistant_id`,`sessionNumber`,`sessionType`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `student_subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`student_id` int NOT NULL,
	`subject_id` int NOT NULL,
	`enrolledAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `student_subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `student_subjects_student_subject_unique` UNIQUE(`student_id`,`subject_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `subject_assistants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`assignedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `subject_assistants_id` PRIMARY KEY(`id`),
	CONSTRAINT `subject_assistants_subject_id_assistant_id_key` UNIQUE(`subject_id`,`assistant_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`code` varchar(20) NOT NULL,
	`academic_year` varchar(9) NOT NULL DEFAULT '',
	`sort_order` int NOT NULL DEFAULT 0,
	`absenceThreshold` int NOT NULL DEFAULT 5,
	`sessionTypeLimits` json NOT NULL DEFAULT ('{}'),
	`minAttendancePct` int,
	`qr_rotate_interval_sec` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`allowSelfEnrollment` boolean NOT NULL DEFAULT false,
	`enrollCode` varchar(12),
	`smer` varchar(10) NOT NULL DEFAULT 'PR',
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`assistant_id` int NOT NULL,
	`department_id` int,
	`study_program_id` int,
	`weekly_hours` json NOT NULL DEFAULT ('{}'),
	CONSTRAINT `subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_subjects_enroll_code` UNIQUE(`enrollCode`),
	CONSTRAINT `uq_subjects_code_year_smer` UNIQUE(`code`,`academic_year`,`smer`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `attendance_summaries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`student_id` int NOT NULL,
	`subject_id` int NOT NULL,
	`academic_year` varchar(9) NOT NULL,
	`attended_count` int NOT NULL,
	`total_sessions` int NOT NULL,
	`aggregated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `attendance_summaries_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_summaries_student_subject_unique` UNIQUE(`student_id`,`subject_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `attendances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`student_id` int NOT NULL,
	`session_id` int NOT NULL,
	`recordedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `attendances_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendances_student_session_unique` UNIQUE(`student_id`,`session_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `score_cells` (
	`id` int AUTO_INCREMENT NOT NULL,
	`value` varchar(500),
	`row_id` int NOT NULL,
	`column_id` int NOT NULL,
	CONSTRAINT `score_cells_id` PRIMARY KEY(`id`),
	CONSTRAINT `score_cells_row_id_column_id_key` UNIQUE(`row_id`,`column_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `score_columns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`type` varchar(20) NOT NULL DEFAULT 'number',
	`formula` varchar(500),
	`position` int NOT NULL DEFAULT 0,
	`maxPoints` double,
	`passThreshold` double,
	`isHidden` boolean NOT NULL DEFAULT false,
	`student_visible` boolean NOT NULL DEFAULT true,
	`release_at` datetime(6),
	`sheet_id` int NOT NULL,
	CONSTRAINT `score_columns_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `score_rows` (
	`id` int AUTO_INCREMENT NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`studentId` int,
	`studentName` varchar(150),
	`indexNumber` varchar(30),
	`transferredFromYear` varchar(20),
	`sheet_id` int NOT NULL,
	CONSTRAINT `score_rows_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `score_sheets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`academicYear` varchar(20) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`is_locked` boolean NOT NULL DEFAULT false,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	CONSTRAINT `score_sheets_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sheet_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`label` varchar(200) NOT NULL,
	`snapshot` json NOT NULL,
	`parentVersionId` int,
	`isFullSnapshot` boolean NOT NULL DEFAULT true,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`sheet_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	CONSTRAINT `sheet_versions_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `form_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`form_id` int NOT NULL,
	`label` varchar(300) NOT NULL,
	`type` varchar(20) NOT NULL DEFAULT 'text',
	`required` boolean NOT NULL DEFAULT false,
	`options` json DEFAULT ('[]'),
	`position` int NOT NULL DEFAULT 0,
	`condition` json,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `form_questions_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `form_responses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`form_id` int NOT NULL,
	`student_id` int,
	`answers` json NOT NULL DEFAULT ('{}'),
	`submittedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`ip` varchar(45),
	CONSTRAINT `form_responses_id` PRIMARY KEY(`id`),
	CONSTRAINT `form_responses_form_student_uniq` UNIQUE(`form_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `form_shares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`form_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`permission` varchar(8) NOT NULL,
	`shared_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `form_shares_id` PRIMARY KEY(`id`),
	CONSTRAINT `form_shares_form_assistant_unique` UNIQUE(`form_id`,`assistant_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `forms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` longtext,
	`publicToken` varchar(64) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`isResultsPublic` boolean NOT NULL DEFAULT false,
	`openAt` datetime(6),
	`closeAt` datetime(6),
	`assistant_id` int NOT NULL,
	`subject_id` int,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `forms_id` PRIMARY KEY(`id`),
	CONSTRAINT `forms_publicToken_unique` UNIQUE(`publicToken`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `notification_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipient_id` int NOT NULL,
	`recipient_role` varchar(16) NOT NULL,
	`category` varchar(32) NOT NULL,
	`channel` varchar(16) NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `notification_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_notification_preferences_recipient_category_channel` UNIQUE(`recipient_id`,`recipient_role`,`category`,`channel`),
	CONSTRAINT `notification_preferences_role_check` CHECK(`notification_preferences`.`recipient_role` IN ('student', 'assistant')),
	CONSTRAINT `notification_preferences_category_check` CHECK(`notification_preferences`.`category` IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS')),
	CONSTRAINT `notification_preferences_channel_check` CHECK(`notification_preferences`.`channel` IN ('IN_APP', 'EMAIL'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `notification_reads` (
	`notification_id` int NOT NULL,
	`student_id` int NOT NULL,
	`readAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `notification_reads_pkey` PRIMARY KEY(`notification_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int,
	`assistant_id` int,
	`type` varchar(50) NOT NULL DEFAULT 'ABSENCE_WARNING',
	`category` varchar(32) NOT NULL DEFAULT 'GENERAL',
	`message` longtext NOT NULL,
	`target_student_id` int,
	`target_type` varchar(32),
	`target_id` int,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `notifications_category_check` CHECK(`notifications`.`category` IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS')),
	CONSTRAINT `notifications_target_type_check` CHECK(`notifications`.`target_type` IS NULL OR `notifications`.`target_type` IN ('grade', 'assignment', 'office_hour', 'exam')),
	CONSTRAINT `notifications_target_pair_check` CHECK((`notifications`.`target_type` IS NULL) = (`notifications`.`target_id` IS NULL))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `poll_options` (
	`id` int AUTO_INCREMENT NOT NULL,
	`post_id` int NOT NULL,
	`label` varchar(200) NOT NULL,
	`position` smallint NOT NULL DEFAULT 0,
	`vote_count` int NOT NULL DEFAULT 0,
	CONSTRAINT `poll_options_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `poll_votes` (
	`post_id` int NOT NULL,
	`student_id` int NOT NULL,
	`option_id` int NOT NULL,
	`voted_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `poll_votes_post_id_student_id_pk` PRIMARY KEY(`post_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `post_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`post_id` int NOT NULL,
	`fileId` varchar(512) NOT NULL,
	`fileName` varchar(300) NOT NULL,
	`mimeType` varchar(127) NOT NULL DEFAULT 'application/octet-stream',
	`size` int NOT NULL DEFAULT 0,
	`uploadedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `post_attachments_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `post_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assistant_id` int NOT NULL,
	`subject_id` int,
	`name` varchar(200) NOT NULL,
	`title` varchar(300) NOT NULL DEFAULT '',
	`content` longtext NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `post_templates_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`content` longtext NOT NULL,
	`isPublished` boolean NOT NULL DEFAULT false,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`publish_at` datetime(6),
	`expires_at` datetime(6),
	`lock_after` datetime(6),
	`notify_on_publish` boolean NOT NULL DEFAULT false,
	`publish_to_all_groups` boolean NOT NULL DEFAULT false,
	`poll_closes_at` datetime(6),
	`pinned_at` datetime(6),
	CONSTRAINT `posts_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `material_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`material_id` int NOT NULL,
	`fileId` varchar(512) NOT NULL,
	`fileName` varchar(300) NOT NULL,
	`mimeType` varchar(127) NOT NULL DEFAULT 'application/octet-stream',
	`size` int NOT NULL DEFAULT 0,
	`uploadedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `material_attachments_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `material_public_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token` varchar(36) NOT NULL,
	`material_id` int NOT NULL,
	`expires_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `material_public_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `material_public_tokens_token_unique` UNIQUE(`token`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`description` longtext NOT NULL DEFAULT (''),
	`folder` varchar(200) NOT NULL DEFAULT '',
	`sortOrder` int NOT NULL DEFAULT 0,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`publish_at` datetime(6),
	`expires_at` datetime(6),
	`lock_after` datetime(6),
	`notify_on_publish` boolean NOT NULL DEFAULT false,
	`is_locked` boolean NOT NULL DEFAULT false,
	`is_published` boolean NOT NULL DEFAULT false,
	CONSTRAINT `materials_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `activity_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`activity_id` int NOT NULL,
	`fileId` varchar(512) NOT NULL,
	`fileName` varchar(300) NOT NULL,
	`mimeType` varchar(127) NOT NULL DEFAULT 'application/octet-stream',
	`size` int NOT NULL DEFAULT 0,
	`uploadedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `activity_attachments_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `activity_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`activity_id` int NOT NULL,
	`student_id` int NOT NULL,
	`score` double,
	`comment` longtext,
	`submittedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `activity_submissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_activity_submissions_unique` UNIQUE(`activity_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `attempt_answers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`attempt_id` int NOT NULL,
	`question_id` int NOT NULL,
	`selectedOptions` json NOT NULL DEFAULT ('[]'),
	CONSTRAINT `attempt_answers_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_attempt_answers_unique` UNIQUE(`attempt_id`,`question_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `practical_activities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`title` varchar(300) NOT NULL,
	`activityType` varchar(100) NOT NULL DEFAULT 'kolokvijum',
	`description` longtext NOT NULL DEFAULT (''),
	`visibleFrom` datetime(6),
	`uploadsOpenAt` datetime(6),
	`uploadsCloseAt` datetime(6),
	`allowedMimeTypes` json NOT NULL DEFAULT ('[]'),
	`maxFileSizeMb` smallint NOT NULL DEFAULT 10,
	`scoreColumnId` int,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `practical_activities_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `question_bank_subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bank_id` int NOT NULL,
	`subject_id` int NOT NULL,
	`linked_by_assistant_id` int,
	`linkedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `question_bank_subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_question_bank_subjects_bank_subject` UNIQUE(`bank_id`,`subject_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `question_banks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `question_banks_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `question_options` (
	`id` int AUTO_INCREMENT NOT NULL,
	`question_id` int NOT NULL,
	`text` varchar(500) NOT NULL,
	`is_correct` boolean NOT NULL DEFAULT false,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `question_options_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `question_tag_assignments` (
	`question_id` int NOT NULL,
	`tag_id` int NOT NULL,
	CONSTRAINT `question_tag_assignments_question_id_tag_id_pk` PRIMARY KEY(`question_id`,`tag_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `question_tags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bank_id` int NOT NULL,
	`name` varchar(50) NOT NULL,
	`color` varchar(7) NOT NULL DEFAULT '#6366f1',
	CONSTRAINT `question_tags_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_question_tags_bank_name` UNIQUE(`bank_id`,`name`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bank_id` int NOT NULL,
	`text` longtext NOT NULL,
	`type` varchar(20) NOT NULL DEFAULT 'single',
	`points` double NOT NULL DEFAULT 1,
	`explanation` longtext,
	`position` int NOT NULL DEFAULT 0,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `questions_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `quiz_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`quiz_id` int NOT NULL,
	`student_id` int NOT NULL,
	`questionOrder` json NOT NULL DEFAULT ('[]'),
	`optionOrders` json NOT NULL DEFAULT ('{}'),
	`startedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`submittedAt` datetime(6),
	`active_attempt_guard` int GENERATED ALWAYS AS (IF(submittedAt IS NULL, 1, NULL)) VIRTUAL,
	`score` double,
	`maxScore` double,
	`draftAnswers` json DEFAULT ('{}'),
	`focusLossCount` int NOT NULL DEFAULT 0,
	`focusEvents` json NOT NULL DEFAULT ('[]'),
	CONSTRAINT `quiz_attempts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_quiz_attempt_active` UNIQUE(`quiz_id`,`student_id`,`active_attempt_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `quiz_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`quiz_id` int NOT NULL,
	`question_id` int NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `quiz_questions_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_quiz_questions_unique` UNIQUE(`quiz_id`,`question_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `quiz_team_windows` (
	`id` int AUTO_INCREMENT NOT NULL,
	`quiz_id` int NOT NULL,
	`team_id` int NOT NULL,
	`opensAt` datetime(6),
	`closesAt` datetime(6),
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `quiz_team_windows_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_quiz_team_windows_quiz_team` UNIQUE(`quiz_id`,`team_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `quizzes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`opensAt` datetime(6),
	`closesAt` datetime(6),
	`durationMinutes` int,
	`maxAttempts` smallint NOT NULL DEFAULT 1,
	`shuffleQuestions` boolean NOT NULL DEFAULT false,
	`shuffleOptions` boolean NOT NULL DEFAULT false,
	`showResultsAfter` varchar(20) NOT NULL DEFAULT 'submission',
	`showDetailedResults` boolean NOT NULL DEFAULT true,
	`scoreColumnId` int,
	`penaltyPercent` double,
	`drawCount` int,
	`drawMode` varchar(20) NOT NULL DEFAULT 'fixed',
	`drawBankId` int,
	`drawTagIds` json,
	`isPractice` boolean NOT NULL DEFAULT false,
	`lockdownMode` boolean NOT NULL DEFAULT false,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `quizzes_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `submission_files` (
	`id` int AUTO_INCREMENT NOT NULL,
	`submission_id` int NOT NULL,
	`fileId` varchar(512) NOT NULL,
	`fileName` varchar(300) NOT NULL,
	`mimeType` varchar(127) NOT NULL DEFAULT 'application/octet-stream',
	`size` int NOT NULL DEFAULT 0,
	`uploadedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`contentHash` varchar(64),
	CONSTRAINT `submission_files_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `assistant_todos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assistant_id` int NOT NULL,
	`content` longtext NOT NULL,
	`is_done` boolean NOT NULL DEFAULT false,
	`position` int NOT NULL DEFAULT 0,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `assistant_todos_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `news_posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(220) NOT NULL,
	`summary` longtext NOT NULL,
	`content_markdown` longtext NOT NULL,
	`type` enum('maintenance','news','info') NOT NULL DEFAULT 'news',
	`is_published` boolean NOT NULL DEFAULT false,
	`author_id` int,
	`author_role` varchar(30) NOT NULL DEFAULT 'super_admin',
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`published_at` datetime(6),
	CONSTRAINT `news_posts_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actor_id` int NOT NULL,
	`actor_role` varchar(30) NOT NULL,
	`faculty_id` int,
	`action` enum('login','logout','password_reset','two_factor_enabled','two_factor_disabled','session_created','session_updated','session_deleted','attendance_added','attendance_removed','student_activated','student_deactivated','student_approved','student_faculty_changed','assistant_activated','assistant_deactivated','assistant_institution_changed','assistant_plan_changed','license_issued','license_activated','license_revoked','license_deactivated','license_reactivated','license_extended','license_upgraded','license_expired','license_sent','license_deleted','sheet_created','sheet_deleted','sheet_locked','sheet_unlocked','form_created','form_deleted','quiz_created','quiz_deleted','quiz_published','assistant_created','department_created','department_archived','chair_created','chair_archived','faculty_created','faculty_updated','faculty_deleted','university_created','university_updated','university_deleted','department_updated','chair_updated','manager_created','manager_deleted','invoice_created','invoice_updated','invoice_issued','invoice_paid','invoice_voided','api_contract_version_created','api_contract_version_updated','api_contract_change_created','api_change_subscription_updated','data_quality_run_started','data_quality_exception_updated','data_quality_remediation_created','data_quality_remediation_approved','data_quality_remediation_applied','data_quality_remediation_rolled_back') NOT NULL,
	`entity_type` varchar(60),
	`entity_id` int,
	`meta` longtext,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `content_drafts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entity_type` varchar(30) NOT NULL,
	`entity_id` int,
	`entity_null_guard` int GENERATED ALWAYS AS (IF(entity_id IS NULL, 1, NULL)) VIRTUAL,
	`assistant_id` int NOT NULL,
	`subject_id` int,
	`content` json NOT NULL DEFAULT ('{}'),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`expires_at` datetime(6) NOT NULL DEFAULT (CURRENT_TIMESTAMP(6) + INTERVAL 7 DAY),
	CONSTRAINT `content_drafts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_content_drafts_entity_non_null` UNIQUE(`entity_type`,`entity_id`,`assistant_id`),
	CONSTRAINT `uq_content_drafts_entity_null` UNIQUE(`entity_type`,`assistant_id`,`entity_null_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `office_hours_bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slot_id` int NOT NULL,
	`student_id` int NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'confirmed',
	`note` longtext NOT NULL DEFAULT (''),
	`booked_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`cancelled_at` datetime(6),
	CONSTRAINT `office_hours_bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_booking_slot_student` UNIQUE(`slot_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `office_hours_slots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assistant_id` int NOT NULL,
	`subject_id` int,
	`starts_at` datetime(6) NOT NULL,
	`ends_at` datetime(6) NOT NULL,
	`location` varchar(200) NOT NULL DEFAULT '',
	`max_bookings` smallint NOT NULL DEFAULT 1,
	`is_active` boolean NOT NULL DEFAULT true,
	`notes` longtext NOT NULL DEFAULT (''),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `office_hours_slots_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `activity_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assistant_id` int,
	`faculty_id` int,
	`subject_id` int,
	`entity` enum('post','material','quiz','form','session','scoresheet','practical') NOT NULL,
	`action` enum('created','updated','deleted','published','unpublished','locked','graded','submitted') NOT NULL,
	`entity_id` int,
	`entity_title` varchar(300) NOT NULL DEFAULT '',
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `activity_logs_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `document_folders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`parent_id` int,
	`name` varchar(200) NOT NULL,
	`assistant_id` int NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `document_folders_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `document_shares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`document_id` int,
	`folder_id` int,
	`assistant_id` int NOT NULL,
	`permission` varchar(8) NOT NULL,
	`shared_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `document_shares_id` PRIMARY KEY(`id`),
	CONSTRAINT `document_shares_document_assistant_unique` UNIQUE(`document_id`,`assistant_id`),
	CONSTRAINT `document_shares_folder_assistant_unique` UNIQUE(`folder_id`,`assistant_id`),
	CONSTRAINT `document_shares_target_check` CHECK((`document_shares`.`document_id` IS NOT NULL) <> (`document_shares`.`folder_id` IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `document_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`description` varchar(500),
	`content` json NOT NULL DEFAULT ('{"type":"doc","content":[]}'),
	`header_config` json NOT NULL DEFAULT ('{}'),
	`footer_config` json NOT NULL DEFAULT ('{}'),
	`page_config` json NOT NULL DEFAULT ('{}'),
	`created_by` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `document_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `document_templates_faculty_name_unique` UNIQUE(`faculty_id`,`name`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`subject_id` int NOT NULL,
	`folder_id` int,
	`owner_assistant_id` int NOT NULL,
	`content` json NOT NULL DEFAULT ('{"type":"doc","content":[]}'),
	`header_config` json NOT NULL DEFAULT ('{}'),
	`footer_config` json NOT NULL DEFAULT ('{}'),
	`page_config` json NOT NULL DEFAULT ('{}'),
	`sort_order` int NOT NULL DEFAULT 0,
	`editing_session_id` varchar(36),
	`editing_by_assistant_id` int,
	`editing_expires_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `deck_folders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`parent_id` int,
	`name` varchar(200) NOT NULL,
	`assistant_id` int NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `deck_folders_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `deck_shares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deck_id` int,
	`folder_id` int,
	`assistant_id` int NOT NULL,
	`permission` varchar(8) NOT NULL,
	`shared_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `deck_shares_id` PRIMARY KEY(`id`),
	CONSTRAINT `deck_shares_deck_assistant_unique` UNIQUE(`deck_id`,`assistant_id`),
	CONSTRAINT `deck_shares_folder_assistant_unique` UNIQUE(`folder_id`,`assistant_id`),
	CONSTRAINT `deck_shares_target_check` CHECK((`deck_shares`.`deck_id` IS NOT NULL) <> (`deck_shares`.`folder_id` IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `decks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`subject_id` int NOT NULL,
	`folder_id` int,
	`owner_assistant_id` int NOT NULL,
	`slides` json NOT NULL DEFAULT ('{"version":1,"slides":[]}'),
	`deck_config` json NOT NULL DEFAULT ('{}'),
	`sort_order` int NOT NULL DEFAULT 0,
	`editing_session_id` varchar(36),
	`editing_by_assistant_id` int,
	`editing_expires_at` datetime(6),
	`locked_at` datetime(6),
	`locked_by_assistant_id` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `decks_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_eligibility_conditions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`exam_term_id` int NOT NULL,
	`sheet_id` int NOT NULL,
	`column_id` int NOT NULL,
	`operator` varchar(2) NOT NULL,
	`threshold_value` double NOT NULL,
	CONSTRAINT `exam_eligibility_conditions_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_paper_packages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`exam_term_id` int,
	`title` varchar(200) NOT NULL,
	`bank_id` int NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'draft',
	`version` int NOT NULL DEFAULT 1,
	`seed` varchar(128) NOT NULL,
	`variant_count` int NOT NULL,
	`snapshot_hash` varchar(64) NOT NULL,
	`export_metadata` json NOT NULL,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`finalized_by` int,
	`finalized_at` datetime(6),
	`draft_finalizer_guard` int GENERATED ALWAYS AS (CASE WHEN status = 'draft' THEN finalized_by ELSE NULL END) VIRTUAL,
	CONSTRAINT `exam_paper_packages_id` PRIMARY KEY(`id`),
	CONSTRAINT `ck_exam_paper_packages_status` CHECK(`exam_paper_packages`.`status` IN ('draft', 'finalized')),
	CONSTRAINT `ck_exam_paper_draft_finalizer` CHECK(`exam_paper_packages`.`draft_finalizer_guard` IS NULL),
	CONSTRAINT `ck_exam_paper_packages_finalization` CHECK((`exam_paper_packages`.`status` = 'draft' AND `exam_paper_packages`.`finalized_at` IS NULL) OR (`exam_paper_packages`.`status` = 'finalized' AND `exam_paper_packages`.`finalized_at` IS NOT NULL)),
	CONSTRAINT `ck_exam_paper_packages_version_positive` CHECK(`exam_paper_packages`.`version` > 0),
	CONSTRAINT `ck_exam_paper_packages_variant_count` CHECK(`exam_paper_packages`.`variant_count` BETWEEN 1 AND 20)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_paper_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`package_id` int NOT NULL,
	`source_question_id` int NOT NULL,
	`position` int NOT NULL,
	`text` longtext NOT NULL,
	`type` varchar(16) NOT NULL,
	`points` double NOT NULL,
	`explanation` longtext,
	`options` json NOT NULL DEFAULT ('[]'),
	`outcome` varchar(200),
	`topic` varchar(200),
	`difficulty` varchar(16) NOT NULL DEFAULT 'unspecified',
	CONSTRAINT `exam_paper_questions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_exam_paper_questions_package_position` UNIQUE(`package_id`,`position`),
	CONSTRAINT `ck_exam_paper_questions_position` CHECK(`exam_paper_questions`.`position` >= 0),
	CONSTRAINT `ck_exam_paper_questions_type` CHECK(`exam_paper_questions`.`type` IN ('single', 'multiple', 'truefalse')),
	CONSTRAINT `ck_exam_paper_questions_points` CHECK(`exam_paper_questions`.`points` >= 0),
	CONSTRAINT `ck_exam_paper_questions_options` CHECK(JSON_TYPE(`exam_paper_questions`.`options`) = 'ARRAY'),
	CONSTRAINT `ck_exam_paper_questions_difficulty` CHECK(`exam_paper_questions`.`difficulty` IN ('unspecified', 'easy', 'medium', 'hard'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_paper_variants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`package_id` int NOT NULL,
	`variant_number` int NOT NULL,
	`seed` varchar(160) NOT NULL,
	`question_ids` json NOT NULL DEFAULT ('[]'),
	`option_orders` json NOT NULL DEFAULT ('{}'),
	CONSTRAINT `exam_paper_variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_exam_paper_variants_package_number` UNIQUE(`package_id`,`variant_number`),
	CONSTRAINT `ck_exam_paper_variants_number` CHECK(`exam_paper_variants`.`variant_number` BETWEEN 1 AND 20),
	CONSTRAINT `ck_exam_paper_variants_question_ids` CHECK(JSON_TYPE(`exam_paper_variants`.`question_ids`) = 'ARRAY'),
	CONSTRAINT `ck_exam_paper_variants_option_orders` CHECK(JSON_TYPE(`exam_paper_variants`.`option_orders`) = 'OBJECT')
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_registrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`exam_term_id` int NOT NULL,
	`student_id` int NOT NULL,
	`registered_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`assigned_slot_at` datetime(6),
	CONSTRAINT `exam_registrations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_exam_registrations_term_student` UNIQUE(`exam_term_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_seat_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`exam_term_id` int NOT NULL,
	`student_id` int NOT NULL,
	`seat_number` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `exam_seat_assignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_exam_seats_term_student` UNIQUE(`exam_term_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `exam_terms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`exam_at` datetime(6) NOT NULL,
	`location` varchar(200) NOT NULL DEFAULT '',
	`registration_deadline` datetime(6),
	`max_seats` int,
	`notes` longtext NOT NULL DEFAULT (''),
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `exam_terms_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `project_team_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`team_id` int NOT NULL,
	`subject_id` int NOT NULL,
	`student_id` int NOT NULL,
	`joined_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `project_team_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_project_team_members_subject_student` UNIQUE(`subject_id`,`student_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `project_teams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`scoreColumnId` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `project_teams_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `syllabus_weeks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject_id` int NOT NULL,
	`week_number` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` longtext NOT NULL DEFAULT (''),
	`material_ids` json NOT NULL DEFAULT ('[]'),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `syllabus_weeks_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_syllabus_weeks_subject_week` UNIQUE(`subject_id`,`week_number`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `flashcard_set_public_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token` varchar(36) NOT NULL,
	`set_id` int NOT NULL,
	`expires_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `flashcard_set_public_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `flashcard_set_public_tokens_token_unique` UNIQUE(`token`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `flashcard_sets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`subject_id` int NOT NULL,
	`student_id` int NOT NULL,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `flashcard_sets_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `flashcards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`set_id` int NOT NULL,
	`question` longtext NOT NULL,
	`answer` longtext NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `flashcards_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `published_flashcard_sets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`subject_id` int NOT NULL,
	`assistant_id` int NOT NULL,
	`published_at` datetime(6),
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `published_flashcard_sets_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `published_flashcards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`set_id` int NOT NULL,
	`question` longtext NOT NULL,
	`answer` longtext NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `published_flashcards_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `licenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(32) NOT NULL,
	`plan` varchar(32) NOT NULL,
	`status` varchar(24) NOT NULL DEFAULT 'unused',
	`max_subjects` int,
	`max_storage_bytes` bigint,
	`bound_type` varchar(24),
	`bound_id` int,
	`issued_to_email` longtext,
	`notes` longtext,
	`discount_note` longtext,
	`is_trial` boolean NOT NULL DEFAULT false,
	`trial_days` int,
	`issued_by` int,
	`issued_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`activated_at` datetime(6),
	`expires_at` datetime(6),
	`last_reminder_sent_at` datetime(6),
	`revoked_at` datetime(6),
	`revoked_reason` longtext,
	`supersedes_license_id` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `licenses_id` PRIMARY KEY(`id`),
	CONSTRAINT `licenses_key_unique` UNIQUE(`key`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `plan_definitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(32) NOT NULL,
	`label` varchar(64) NOT NULL,
	`features` json NOT NULL DEFAULT ('[]'),
	`max_subjects` int,
	`max_storage_bytes` bigint,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `plan_definitions_id` PRIMARY KEY(`id`),
	CONSTRAINT `plan_definitions_name_unique` UNIQUE(`name`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `billing_invoice_lines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoice_id` int NOT NULL,
	`description` longtext NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`unit_price_minor` bigint NOT NULL,
	`line_subtotal_minor` bigint NOT NULL,
	`vat_rate_bps` int NOT NULL DEFAULT 2000,
	`line_vat_minor` bigint NOT NULL,
	`line_total_minor` bigint NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `billing_invoice_lines_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `billing_invoice_number_seq` (
	`year` int NOT NULL,
	`last_seq` int NOT NULL DEFAULT 0,
	CONSTRAINT `billing_invoice_number_seq_year` PRIMARY KEY(`year`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `billing_invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`number` varchar(32),
	`status` varchar(16) NOT NULL DEFAULT 'draft',
	`license_id` int,
	`bound_type` varchar(24),
	`bound_id` int,
	`plan` varchar(32),
	`duration_days` int,
	`buyer_name` longtext,
	`buyer_legal_name` longtext,
	`buyer_address` longtext,
	`buyer_city` longtext,
	`buyer_country` longtext DEFAULT ('Serbia'),
	`buyer_pib` varchar(16),
	`buyer_vat_id` varchar(24),
	`buyer_registration_no` varchar(32),
	`buyer_email` longtext,
	`seller_snapshot` json,
	`currency` varchar(3) NOT NULL DEFAULT 'RSD',
	`subtotal_minor` bigint NOT NULL DEFAULT 0,
	`vat_rate_bps` int NOT NULL DEFAULT 2000,
	`vat_minor` bigint NOT NULL DEFAULT 0,
	`total_minor` bigint NOT NULL DEFAULT 0,
	`issue_date` date,
	`supply_date` date,
	`due_date` date,
	`pdf_storage_key` longtext,
	`paid_at` datetime(6),
	`payment_ref` longtext,
	`void_reason` longtext,
	`voided_at` datetime(6),
	`credit_note_of_id` int,
	`dunning_stage` int NOT NULL DEFAULT 0,
	`dunning_last_sent_at` datetime(6),
	`notes` longtext,
	`issued_by` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `billing_invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `invoices_number_unique` UNIQUE(`number`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_keys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(150) NOT NULL,
	`keyHash` varchar(64) NOT NULL,
	`keyPrefix` varchar(16) NOT NULL,
	`key_prefix_unique_guard` varchar(16) GENERATED ALWAYS AS (IF(CHAR_LENGTH(keyPrefix) = 16, keyPrefix, NULL)) VIRTUAL,
	`universityId` int,
	`facultyId` int,
	`scopes` json NOT NULL,
	`createdBy` int NOT NULL,
	`createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`lastUsedAt` datetime(6),
	`revokedAt` datetime(6),
	`requestCount` bigint NOT NULL DEFAULT 0,
	CONSTRAINT `api_keys_id` PRIMARY KEY(`id`),
	CONSTRAINT `api_keys_keyHash_unique` UNIQUE(`keyHash`),
	CONSTRAINT `uq_api_keys_key_prefix_v2` UNIQUE(`key_prefix_unique_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_change_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`api_key_id` int NOT NULL,
	`channel` varchar(16) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `api_change_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_api_change_subscriptions_key_channel` UNIQUE(`api_key_id`,`channel`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_contract_changes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`version_id` int NOT NULL,
	`path` varchar(255) NOT NULL,
	`field` varchar(255),
	`change_type` varchar(16) NOT NULL,
	`breaking` boolean NOT NULL DEFAULT false,
	`summary` longtext NOT NULL,
	`migration_notes` longtext,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `api_contract_changes_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_contract_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(80) NOT NULL,
	`version` varchar(32) NOT NULL,
	`status` varchar(16) NOT NULL,
	`release_at` datetime(6) NOT NULL,
	`deprecation_at` datetime(6),
	`sunset_at` datetime(6),
	`migration_url` longtext,
	`notes` longtext,
	`created_by` int NOT NULL,
	`updated_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `api_contract_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_api_contract_versions_slug_version` UNIQUE(`slug`,`version`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `data_quality_exceptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`run_id` int NOT NULL,
	`university_id` int,
	`faculty_id` int,
	`check_code` varchar(80) NOT NULL,
	`entity_type` varchar(50) NOT NULL,
	`entity_id` int,
	`fingerprint` varchar(64) NOT NULL,
	`severity` varchar(16) NOT NULL,
	`details` json NOT NULL DEFAULT ('{}'),
	`status` varchar(16) NOT NULL DEFAULT 'open',
	`assignee_id` int,
	`resolution_note` longtext,
	`first_seen_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`last_seen_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`resolved_at` datetime(6),
	`resolved_by` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `data_quality_exceptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_data_quality_exceptions_fingerprint` UNIQUE(`fingerprint`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `data_quality_runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`university_id` int,
	`faculty_id` int,
	`initiated_by` int NOT NULL,
	`status` varchar(16) NOT NULL,
	`scope_university` int GENERATED ALWAYS AS (COALESCE(university_id, 0)) VIRTUAL,
	`scope_faculty` int GENERATED ALWAYS AS (COALESCE(faculty_id, 0)) VIRTUAL,
	`running_guard` int GENERATED ALWAYS AS (IF(status = 'running', 1, NULL)) VIRTUAL,
	`started_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`finished_at` datetime(6),
	`summary` json NOT NULL DEFAULT ('{"total":0,"critical":0,"high":0,"medium":0,"low":0}'),
	`error_code` varchar(80),
	CONSTRAINT `data_quality_runs_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_data_quality_running_scope` UNIQUE(`scope_university`,`scope_faculty`,`running_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `data_quality_remediation_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`run_id` int NOT NULL,
	`exception_id` int NOT NULL,
	`action_code` varchar(80) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'preview',
	`before_snapshot` json NOT NULL,
	`after_snapshot` json NOT NULL,
	`precondition_hash` varchar(64) NOT NULL,
	`applied_at` datetime(6),
	`rolled_back_at` datetime(6),
	`error_code` varchar(80),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `data_quality_remediation_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_dq_remediation_items_run_exception` UNIQUE(`run_id`,`exception_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `data_quality_remediation_runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`university_id` int,
	`faculty_id` int,
	`scope_university` int GENERATED ALWAYS AS (COALESCE(university_id, 0)) VIRTUAL,
	`scope_faculty` int GENERATED ALWAYS AS (COALESCE(faculty_id, 0)) VIRTUAL,
	`created_by` int NOT NULL,
	`approved_by` int,
	`action_code` varchar(80) NOT NULL,
	`rule_version` varchar(32) NOT NULL,
	`status` varchar(24) NOT NULL DEFAULT 'draft',
	`item_count` int NOT NULL DEFAULT 0,
	`success_count` int NOT NULL DEFAULT 0,
	`failure_count` int NOT NULL DEFAULT 0,
	`idempotency_key` varchar(128) NOT NULL,
	`request_hash` varchar(64) NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`approved_at` datetime(6),
	`completed_at` datetime(6),
	`lease_until` datetime(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`error_code` varchar(80),
	CONSTRAINT `data_quality_remediation_runs_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_dq_remediation_scope_idempotency` UNIQUE(`scope_university`,`scope_faculty`,`idempotency_key`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `storage_quota_alerts` (
	`scope` varchar(200) NOT NULL,
	`last_state` varchar(16) NOT NULL,
	`last_alerted_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `storage_quota_alerts_scope` PRIMARY KEY(`scope`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `oauth_grants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`role` varchar(20) NOT NULL,
	`client_id` varchar(100) NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`last_used_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`revoked_at` datetime(6),
	CONSTRAINT `oauth_grants_id` PRIMARY KEY(`id`),
	CONSTRAINT `oauth_grants_user_role_client_unique` UNIQUE(`user_id`,`role`,`client_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `department_quota_allocations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`department_id` int NOT NULL,
	`max_storage_bytes` bigint,
	`max_license_seats` int,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `department_quota_allocations_id` PRIMARY KEY(`id`),
	CONSTRAINT `department_quota_allocations_department_id_unique` UNIQUE(`department_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `usage_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bound_type` varchar(20) NOT NULL,
	`bound_id` int NOT NULL,
	`active_student_count` int NOT NULL,
	`storage_bytes_used` bigint NOT NULL,
	`storage_bytes_quota` bigint,
	`captured_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `usage_snapshots_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `resource_booking_equipment` (
	`id` int AUTO_INCREMENT NOT NULL,
	`booking_id` int NOT NULL,
	`resource_id` int NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	CONSTRAINT `resource_booking_equipment_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `resource_bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`room_id` int,
	`resource_id` int,
	`booked_by_user_id` int,
	`booked_by_role` varchar(20) NOT NULL,
	`start_time` datetime(6) NOT NULL,
	`end_time` datetime(6) NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'confirmed',
	`booking_type` varchar(20) NOT NULL DEFAULT 'lecture',
	`purpose` longtext NOT NULL DEFAULT (''),
	`candidate_name` varchar(200),
	`mentor_name` varchar(200),
	`thesis_title` varchar(300),
	`guest_name` varchar(200),
	`guest_email` varchar(150),
	`department_id` int,
	`chair_id` int,
	`study_program_id` int,
	`contact_email` varchar(150) NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`cancelled_at` datetime(6),
	`decided_at` datetime(6),
	CONSTRAINT `resource_bookings_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `resources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`equipment_type` varchar(50) NOT NULL DEFAULT '',
	`capacity` int,
	`description` longtext NOT NULL DEFAULT (''),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `resources_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `room_equipment` (
	`id` int AUTO_INCREMENT NOT NULL,
	`room_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`note` longtext NOT NULL DEFAULT (''),
	CONSTRAINT `room_equipment_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`room_type` varchar(20) NOT NULL DEFAULT 'classroom',
	`capacity` int,
	`description` longtext NOT NULL DEFAULT (''),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `rooms_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sis_connectors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`provider` varchar(24) NOT NULL,
	`base_url` longtext,
	`endpoint_path` varchar(200) NOT NULL DEFAULT '/students',
	`field_mapping` json NOT NULL DEFAULT ('{}'),
	`schedule` varchar(80),
	`credentials_ciphertext` longtext,
	`is_active` boolean NOT NULL DEFAULT true,
	`cursor` longtext,
	`last_test_at` datetime(6),
	`last_run_at` datetime(6),
	`last_error` longtext,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `sis_connectors_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sis_entity_mappings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`connector_id` int NOT NULL,
	`entity_type` varchar(16) NOT NULL,
	`external_id` varchar(255) NOT NULL,
	`local_id` int NOT NULL,
	`last_seen_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `sis_entity_mappings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_sis_entity_mappings_connector_entity_external` UNIQUE(`connector_id`,`entity_type`,`external_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sis_sync_conflicts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`connector_id` int NOT NULL,
	`run_id` int,
	`entity_type` varchar(16) NOT NULL,
	`external_id` varchar(255) NOT NULL,
	`local_id` int,
	`reason` varchar(80) NOT NULL,
	`incoming` json NOT NULL DEFAULT ('{}'),
	`current` json,
	`status` varchar(16) NOT NULL DEFAULT 'open',
	`resolved_by` int,
	`resolved_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `sis_sync_conflicts_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sis_sync_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`run_id` int NOT NULL,
	`entity_type` varchar(16) NOT NULL,
	`external_id` varchar(255) NOT NULL,
	`action` varchar(16) NOT NULL,
	`local_id` int,
	`details` json NOT NULL DEFAULT ('{}'),
	`error` longtext,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `sis_sync_items_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `sis_sync_runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`connector_id` int NOT NULL,
	`triggered_by` int,
	`mode` varchar(12) NOT NULL,
	`status` varchar(16) NOT NULL,
	`active_run_guard` int GENERATED ALWAYS AS (IF(status IN ('queued', 'running'), 1, NULL)) VIRTUAL,
	`cursor_before` longtext,
	`cursor_after` longtext,
	`counts` json NOT NULL DEFAULT ('{}'),
	`started_at` datetime(6),
	`completed_at` datetime(6),
	`error` longtext,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `sis_sync_runs_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_sis_sync_runs_active` UNIQUE(`connector_id`,`active_run_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `outbox_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`event_id` varchar(36) NOT NULL,
	`event_type` varchar(120) NOT NULL,
	`aggregate_type` varchar(80) NOT NULL,
	`aggregate_id` varchar(120),
	`university_id` int,
	`faculty_id` int,
	`payload` json NOT NULL,
	`occurred_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`published_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `outbox_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_outbox_events_event_id` UNIQUE(`event_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `webhook_deliveries` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`outbox_event_id` bigint NOT NULL,
	`endpoint_id` int NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'pending',
	`attempt_count` int NOT NULL DEFAULT 0,
	`next_attempt_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`locked_until` datetime(6),
	`last_status_code` int,
	`last_error` varchar(500),
	`delivered_at` datetime(6),
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `webhook_deliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_webhook_deliveries_event_endpoint` UNIQUE(`outbox_event_id`,`endpoint_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `webhook_endpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(150) NOT NULL,
	`url` longtext NOT NULL,
	`university_id` int,
	`faculty_id` int,
	`secret_ciphertext` longtext NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `webhook_endpoints_id` PRIMARY KEY(`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `webhook_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`endpoint_id` int NOT NULL,
	`event_type` varchar(120) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `webhook_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_webhook_subscriptions_endpoint_event` UNIQUE(`endpoint_id`,`event_type`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `course_designs` (
	`subject_id` int NOT NULL,
	`published_plan` json NOT NULL DEFAULT ('{"prerequisites":[],"estimates":[],"scheduleChanges":[]}'),
	`draft_plan` json,
	`draft_base_version` int,
	`version` int NOT NULL DEFAULT 1,
	`draft_assistant_id` int,
	`draft_updated_at` datetime(6),
	`published_at` datetime(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `course_designs_subject_id` PRIMARY KEY(`subject_id`),
	CONSTRAINT `ck_course_designs_version_positive` CHECK(`course_designs`.`version` > 0),
	CONSTRAINT `ck_course_designs_draft_version_pair` CHECK(
    (`course_designs`.`draft_plan` IS NULL AND `course_designs`.`draft_base_version` IS NULL AND `course_designs`.`draft_assistant_id` IS NULL AND `course_designs`.`draft_updated_at` IS NULL)
    OR
    (`course_designs`.`draft_plan` IS NOT NULL AND `course_designs`.`draft_base_version` IS NOT NULL AND `course_designs`.`draft_assistant_id` IS NOT NULL AND `course_designs`.`draft_updated_at` IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `academic_calendar_blackouts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`scope_type` varchar(20) NOT NULL,
	`scope_id` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`reason` longtext,
	`starts_at` datetime(6) NOT NULL,
	`ends_at` datetime(6) NOT NULL,
	`created_by_user_id` int NOT NULL,
	`updated_by_user_id` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `academic_calendar_blackouts_id` PRIMARY KEY(`id`),
	CONSTRAINT `academic_calendar_blackouts_dates_valid` CHECK(`academic_calendar_blackouts`.`starts_at` < `academic_calendar_blackouts`.`ends_at`),
	CONSTRAINT `academic_calendar_blackouts_scope_valid` CHECK(`academic_calendar_blackouts`.`scope_type` IN ('university', 'faculty'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `academic_calendar_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`key` varchar(60) NOT NULL,
	`label` varchar(80) NOT NULL,
	`color` varchar(7) NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_by_user_id` int NOT NULL,
	`updated_by_user_id` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `academic_calendar_categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_academic_calendar_categories_faculty_key` UNIQUE(`faculty_id`,`key`),
	CONSTRAINT `academic_calendar_categories_key_valid` CHECK(`academic_calendar_categories`.`key` REGEXP '^[a-z][a-z0-9_-]{1,59}$'),
	CONSTRAINT `academic_calendar_categories_color_valid` CHECK(`academic_calendar_categories`.`color` REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `academic_calendar_periods` (
	`id` int AUTO_INCREMENT NOT NULL,
	`scope_type` varchar(20) NOT NULL,
	`scope_id` int NOT NULL,
	`academic_year` varchar(9) NOT NULL,
	`kind` varchar(20) NOT NULL,
	`category_key` varchar(60),
	`name` varchar(200) NOT NULL,
	`starts_at` datetime(6) NOT NULL,
	`ends_at` datetime(6) NOT NULL,
	`created_by_user_id` int NOT NULL,
	`updated_by_user_id` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `academic_calendar_periods_id` PRIMARY KEY(`id`),
	CONSTRAINT `academic_calendar_periods_dates_valid` CHECK(`academic_calendar_periods`.`starts_at` < `academic_calendar_periods`.`ends_at`),
	CONSTRAINT `academic_calendar_periods_scope_valid` CHECK(`academic_calendar_periods`.`scope_type` IN ('university', 'faculty')),
	CONSTRAINT `academic_calendar_periods_kind_valid` CHECK(`academic_calendar_periods`.`kind` IN ('semester', 'teaching', 'non_working', 'make_up', 'exam', 'important', 'term', 'enrollment', 'holiday', 'custom'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `release_calendar_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`content_type` varchar(20) NOT NULL,
	`content_id` int NOT NULL,
	`subject_id` int NOT NULL,
	`title` varchar(300) NOT NULL,
	`release_at` datetime(6) NOT NULL,
	`created_by_user_id` int NOT NULL,
	`updated_by_user_id` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `release_calendar_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_release_calendar_content` UNIQUE(`content_type`,`content_id`),
	CONSTRAINT `release_calendar_content_type_valid` CHECK(`release_calendar_entries`.`content_type` IN ('material', 'post', 'form', 'quiz', 'practical', 'document', 'deck'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_content_collection_items` (
	`collection_id` int NOT NULL,
	`reference_id` int NOT NULL,
	`position` int NOT NULL,
	CONSTRAINT `faculty_content_collection_items_collection_id_reference_id_pk` PRIMARY KEY(`collection_id`,`reference_id`),
	CONSTRAINT `faculty_content_collection_items_collection_id_position_key` UNIQUE(`collection_id`,`position`),
	CONSTRAINT `faculty_content_collection_items_position_check` CHECK(`faculty_content_collection_items`.`position` >= 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_content_collections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`owner_id` int NOT NULL,
	`owner_role` varchar(24) NOT NULL,
	`scope` varchar(16) NOT NULL,
	`subject_id` int,
	`title` varchar(200) NOT NULL,
	`description` varchar(2000),
	`state` varchar(16) NOT NULL DEFAULT 'draft',
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`published_at` datetime(6),
	`archived_at` datetime(6),
	CONSTRAINT `faculty_content_collections_id` PRIMARY KEY(`id`),
	CONSTRAINT `faculty_content_collections_owner_role_check` CHECK(`faculty_content_collections`.`owner_role` IN ('assistant', 'faculty_manager')),
	CONSTRAINT `faculty_content_collections_scope_check` CHECK(`faculty_content_collections`.`scope` IN ('faculty', 'subject')),
	CONSTRAINT `faculty_content_collections_state_check` CHECK(`faculty_content_collections`.`state` IN ('draft', 'published', 'archived')),
	CONSTRAINT `faculty_content_collections_scope_subject_check` CHECK((`faculty_content_collections`.`scope` = 'faculty' AND `faculty_content_collections`.`subject_id` IS NULL) OR (`faculty_content_collections`.`scope` = 'subject' AND `faculty_content_collections`.`subject_id` IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_content_reference_taxonomies` (
	`reference_id` int NOT NULL,
	`taxonomy_id` int NOT NULL,
	CONSTRAINT `faculty_content_reference_taxonomies_reference_id_taxonomy_id_pk` PRIMARY KEY(`reference_id`,`taxonomy_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_content_references` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`content_type` varchar(32) NOT NULL,
	`content_id` int NOT NULL,
	`subject_id` int,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `faculty_content_references_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_fcr_faculty_type_content` UNIQUE(`faculty_id`,`content_type`,`content_id`),
	CONSTRAINT `faculty_content_references_content_type_check` CHECK(`faculty_content_references`.`content_type` IN ('document', 'deck', 'form', 'material', 'quiz', 'practical_activity'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `faculty_content_taxonomies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`faculty_id` int NOT NULL,
	`kind` varchar(16) NOT NULL,
	`name` varchar(120) NOT NULL,
	`archived_at` datetime(6),
	`normalized_name` varchar(120) GENERATED ALWAYS AS (LOWER(TRIM(name))) VIRTUAL,
	`active_name_guard` int GENERATED ALWAYS AS (IF(archived_at IS NULL, 1, NULL)) VIRTUAL,
	`created_by` int NOT NULL,
	`updated_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `faculty_content_taxonomies_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_faculty_content_taxonomy_active_name` UNIQUE(`faculty_id`,`kind`,`normalized_name`,`active_name_guard`),
	CONSTRAINT `faculty_content_taxonomies_kind_check` CHECK(`faculty_content_taxonomies`.`kind` IN ('tag', 'category'))
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_usage_alerts` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`api_key_id` int NOT NULL,
	`period_start` date NOT NULL,
	`threshold` smallint NOT NULL,
	`observed_requests` bigint NOT NULL,
	`budget` bigint NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`acknowledged_at` datetime(6),
	`acknowledged_by` int,
	CONSTRAINT `api_usage_alerts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_api_usage_alert_period` UNIQUE(`api_key_id`,`period_start`,`threshold`),
	CONSTRAINT `api_usage_alerts_threshold_check` CHECK(`api_usage_alerts`.`threshold` BETWEEN 1 AND 100),
	CONSTRAINT `api_usage_alerts_observed_requests_check` CHECK(`api_usage_alerts`.`observed_requests` >= 0),
	CONSTRAINT `api_usage_alerts_budget_check` CHECK(`api_usage_alerts`.`budget` > 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_usage_hourly` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`api_key_id` int NOT NULL,
	`university_id` int,
	`faculty_id` int,
	`bucket_start` datetime(6) NOT NULL,
	`operation_id` varchar(120) NOT NULL,
	`status_class` varchar(3) NOT NULL,
	`request_count` bigint NOT NULL,
	`latency_sum_ms` bigint NOT NULL,
	`latency_max_ms` int NOT NULL,
	`flushed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `api_usage_hourly_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_api_usage_hourly_bucket` UNIQUE(`bucket_start`,`api_key_id`,`operation_id`,`status_class`),
	CONSTRAINT `api_usage_hourly_status_class_check` CHECK(`api_usage_hourly`.`status_class` IN ('2xx', '3xx', '4xx', '5xx')),
	CONSTRAINT `api_usage_hourly_request_count_check` CHECK(`api_usage_hourly`.`request_count` >= 0),
	CONSTRAINT `api_usage_hourly_latency_sum_ms_check` CHECK(`api_usage_hourly`.`latency_sum_ms` >= 0),
	CONSTRAINT `api_usage_hourly_latency_max_ms_check` CHECK(`api_usage_hourly`.`latency_max_ms` >= 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
CREATE TABLE `api_usage_quotas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`api_key_id` int NOT NULL,
	`monthly_request_budget` bigint NOT NULL,
	`warning_thresholds` json NOT NULL DEFAULT ('[75,90,100]'),
	`enabled` boolean NOT NULL DEFAULT true,
	`created_by` int NOT NULL,
	`created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	`updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `api_usage_quotas_id` PRIMARY KEY(`id`),
	CONSTRAINT `api_usage_quotas_api_key_id_unique` UNIQUE(`api_key_id`),
	CONSTRAINT `api_usage_quotas_monthly_request_budget_check` CHECK(`api_usage_quotas`.`monthly_request_budget` > 0),
	CONSTRAINT `chk_api_usage_quota_thresholds` CHECK(JSON_LENGTH(`api_usage_quotas`.`warning_thresholds`) > 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;
--> statement-breakpoint
ALTER TABLE `assistants` ADD CONSTRAINT `assistants_universityId_universities_id_fk` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assistants` ADD CONSTRAINT `assistants_facultyId_faculties_id_fk` FOREIGN KEY (`facultyId`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assistants` ADD CONSTRAINT `assistants_departmentId_departments_id_fk` FOREIGN KEY (`departmentId`) REFERENCES `departments`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assistants` ADD CONSTRAINT `assistants_chairId_chairs_id_fk` FOREIGN KEY (`chairId`) REFERENCES `chairs`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculty_managers` ADD CONSTRAINT `faculty_managers_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_universityId_universities_id_fk` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `students` ADD CONSTRAINT `students_facultyId_faculties_id_fk` FOREIGN KEY (`facultyId`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `chairs` ADD CONSTRAINT `chairs_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `departments` ADD CONSTRAINT `departments_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculties` ADD CONSTRAINT `faculties_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculties` ADD CONSTRAINT `faculties_license_id_licenses_id_fk` FOREIGN KEY (`license_id`) REFERENCES `licenses`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_programs` ADD CONSTRAINT `study_programs_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `universities` ADD CONSTRAINT `universities_license_id_licenses_id_fk` FOREIGN KEY (`license_id`) REFERENCES `licenses`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `student_subjects` ADD CONSTRAINT `student_subjects_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `student_subjects` ADD CONSTRAINT `student_subjects_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subject_assistants` ADD CONSTRAINT `subject_assistants_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subject_assistants` ADD CONSTRAINT `subject_assistants_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_study_program_id_study_programs_id_fk` FOREIGN KEY (`study_program_id`) REFERENCES `study_programs`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_summaries` ADD CONSTRAINT `attendance_summaries_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_summaries` ADD CONSTRAINT `attendance_summaries_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_session_id_sessions_id_fk` FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_cells` ADD CONSTRAINT `score_cells_row_id_score_rows_id_fk` FOREIGN KEY (`row_id`) REFERENCES `score_rows`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_cells` ADD CONSTRAINT `score_cells_column_id_score_columns_id_fk` FOREIGN KEY (`column_id`) REFERENCES `score_columns`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_columns` ADD CONSTRAINT `score_columns_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_rows` ADD CONSTRAINT `score_rows_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_sheets` ADD CONSTRAINT `score_sheets_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `score_sheets` ADD CONSTRAINT `score_sheets_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sheet_versions` ADD CONSTRAINT `sheet_versions_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sheet_versions` ADD CONSTRAINT `sheet_versions_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_questions` ADD CONSTRAINT `form_questions_form_id_forms_id_fk` FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_responses` ADD CONSTRAINT `form_responses_form_id_forms_id_fk` FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_responses` ADD CONSTRAINT `form_responses_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_shares` ADD CONSTRAINT `form_shares_form_id_forms_id_fk` FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_shares` ADD CONSTRAINT `form_shares_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `form_shares` ADD CONSTRAINT `form_shares_shared_by_assistants_id_fk` FOREIGN KEY (`shared_by`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `forms` ADD CONSTRAINT `forms_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `forms` ADD CONSTRAINT `forms_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_reads` ADD CONSTRAINT `notification_reads_notification_id_notifications_id_fk` FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_reads` ADD CONSTRAINT `notification_reads_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_target_student_id_students_id_fk` FOREIGN KEY (`target_student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `poll_options` ADD CONSTRAINT `poll_options_post_id_posts_id_fk` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_post_id_posts_id_fk` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_option_id_poll_options_id_fk` FOREIGN KEY (`option_id`) REFERENCES `poll_options`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `post_attachments` ADD CONSTRAINT `post_attachments_post_id_posts_id_fk` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `post_templates` ADD CONSTRAINT `post_templates_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `post_templates` ADD CONSTRAINT `post_templates_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `posts` ADD CONSTRAINT `posts_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `posts` ADD CONSTRAINT `posts_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_attachments` ADD CONSTRAINT `material_attachments_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_public_tokens` ADD CONSTRAINT `material_public_tokens_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `materials` ADD CONSTRAINT `materials_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `materials` ADD CONSTRAINT `materials_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_attachments` ADD CONSTRAINT `activity_attachments_activity_id_practical_activities_id_fk` FOREIGN KEY (`activity_id`) REFERENCES `practical_activities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_submissions` ADD CONSTRAINT `activity_submissions_activity_id_practical_activities_id_fk` FOREIGN KEY (`activity_id`) REFERENCES `practical_activities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_submissions` ADD CONSTRAINT `activity_submissions_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_attempt_id_quiz_attempts_id_fk` FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `practical_activities` ADD CONSTRAINT `practical_activities_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `practical_activities` ADD CONSTRAINT `practical_activities_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_bank_subjects` ADD CONSTRAINT `question_bank_subjects_bank_id_question_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_bank_subjects` ADD CONSTRAINT `question_bank_subjects_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_bank_subjects` ADD CONSTRAINT `question_bank_subjects_linked_by_assistant_id_assistants_id_fk` FOREIGN KEY (`linked_by_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_banks` ADD CONSTRAINT `question_banks_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_banks` ADD CONSTRAINT `question_banks_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_options` ADD CONSTRAINT `question_options_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_tag_assignments` ADD CONSTRAINT `question_tag_assignments_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_tag_assignments` ADD CONSTRAINT `question_tag_assignments_tag_id_question_tags_id_fk` FOREIGN KEY (`tag_id`) REFERENCES `question_tags`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `question_tags` ADD CONSTRAINT `question_tags_bank_id_question_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `questions` ADD CONSTRAINT `questions_bank_id_question_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_attempts` ADD CONSTRAINT `quiz_attempts_quiz_id_quizzes_id_fk` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_attempts` ADD CONSTRAINT `quiz_attempts_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_questions` ADD CONSTRAINT `quiz_questions_quiz_id_quizzes_id_fk` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_questions` ADD CONSTRAINT `quiz_questions_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_team_windows` ADD CONSTRAINT `quiz_team_windows_quiz_id_quizzes_id_fk` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quiz_team_windows` ADD CONSTRAINT `quiz_team_windows_team_id_project_teams_id_fk` FOREIGN KEY (`team_id`) REFERENCES `project_teams`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_drawBankId_question_banks_id_fk` FOREIGN KEY (`drawBankId`) REFERENCES `question_banks`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `submission_files` ADD CONSTRAINT `submission_files_submission_id_activity_submissions_id_fk` FOREIGN KEY (`submission_id`) REFERENCES `activity_submissions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assistant_todos` ADD CONSTRAINT `assistant_todos_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `news_posts` ADD CONSTRAINT `news_posts_author_id_super_admins_id_fk` FOREIGN KEY (`author_id`) REFERENCES `super_admins`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `content_drafts` ADD CONSTRAINT `content_drafts_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `content_drafts` ADD CONSTRAINT `content_drafts_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `office_hours_bookings` ADD CONSTRAINT `office_hours_bookings_slot_id_office_hours_slots_id_fk` FOREIGN KEY (`slot_id`) REFERENCES `office_hours_slots`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `office_hours_bookings` ADD CONSTRAINT `office_hours_bookings_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `office_hours_slots` ADD CONSTRAINT `office_hours_slots_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `office_hours_slots` ADD CONSTRAINT `office_hours_slots_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_folders` ADD CONSTRAINT `document_folders_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_folders` ADD CONSTRAINT `document_folders_parent_id_document_folders_id_fk` FOREIGN KEY (`parent_id`) REFERENCES `document_folders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_folders` ADD CONSTRAINT `document_folders_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_document_id_documents_id_fk` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_folder_id_document_folders_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `document_folders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_shared_by_assistants_id_fk` FOREIGN KEY (`shared_by`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_templates` ADD CONSTRAINT `document_templates_created_by_assistants_id_fk` FOREIGN KEY (`created_by`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_folder_id_document_folders_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `document_folders`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_owner_assistant_id_assistants_id_fk` FOREIGN KEY (`owner_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_editing_by_assistant_id_assistants_id_fk` FOREIGN KEY (`editing_by_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_folders` ADD CONSTRAINT `deck_folders_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_folders` ADD CONSTRAINT `deck_folders_parent_id_deck_folders_id_fk` FOREIGN KEY (`parent_id`) REFERENCES `deck_folders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_folders` ADD CONSTRAINT `deck_folders_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_shares` ADD CONSTRAINT `deck_shares_deck_id_decks_id_fk` FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_shares` ADD CONSTRAINT `deck_shares_folder_id_deck_folders_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `deck_folders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_shares` ADD CONSTRAINT `deck_shares_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `deck_shares` ADD CONSTRAINT `deck_shares_shared_by_assistants_id_fk` FOREIGN KEY (`shared_by`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `decks` ADD CONSTRAINT `decks_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `decks` ADD CONSTRAINT `decks_folder_id_deck_folders_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `deck_folders`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `decks` ADD CONSTRAINT `decks_owner_assistant_id_assistants_id_fk` FOREIGN KEY (`owner_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `decks` ADD CONSTRAINT `decks_editing_by_assistant_id_assistants_id_fk` FOREIGN KEY (`editing_by_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `decks` ADD CONSTRAINT `decks_locked_by_assistant_id_assistants_id_fk` FOREIGN KEY (`locked_by_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_eligibility_conditions` ADD CONSTRAINT `exam_eligibility_conditions_exam_term_id_exam_terms_id_fk` FOREIGN KEY (`exam_term_id`) REFERENCES `exam_terms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_eligibility_conditions` ADD CONSTRAINT `exam_eligibility_conditions_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_eligibility_conditions` ADD CONSTRAINT `exam_eligibility_conditions_column_id_score_columns_id_fk` FOREIGN KEY (`column_id`) REFERENCES `score_columns`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_packages` ADD CONSTRAINT `exam_paper_packages_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_packages` ADD CONSTRAINT `exam_paper_packages_exam_term_id_exam_terms_id_fk` FOREIGN KEY (`exam_term_id`) REFERENCES `exam_terms`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_packages` ADD CONSTRAINT `exam_paper_packages_created_by_assistants_id_fk` FOREIGN KEY (`created_by`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_packages` ADD CONSTRAINT `exam_paper_packages_finalized_by_assistants_id_fk` FOREIGN KEY (`finalized_by`) REFERENCES `assistants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_questions` ADD CONSTRAINT `exam_paper_questions_package_id_exam_paper_packages_id_fk` FOREIGN KEY (`package_id`) REFERENCES `exam_paper_packages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_paper_variants` ADD CONSTRAINT `exam_paper_variants_package_id_exam_paper_packages_id_fk` FOREIGN KEY (`package_id`) REFERENCES `exam_paper_packages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_registrations` ADD CONSTRAINT `exam_registrations_exam_term_id_exam_terms_id_fk` FOREIGN KEY (`exam_term_id`) REFERENCES `exam_terms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_registrations` ADD CONSTRAINT `exam_registrations_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_seat_assignments` ADD CONSTRAINT `exam_seat_assignments_exam_term_id_exam_terms_id_fk` FOREIGN KEY (`exam_term_id`) REFERENCES `exam_terms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_seat_assignments` ADD CONSTRAINT `exam_seat_assignments_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_terms` ADD CONSTRAINT `exam_terms_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exam_terms` ADD CONSTRAINT `exam_terms_created_by_assistants_id_fk` FOREIGN KEY (`created_by`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_team_members` ADD CONSTRAINT `project_team_members_team_id_project_teams_id_fk` FOREIGN KEY (`team_id`) REFERENCES `project_teams`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_team_members` ADD CONSTRAINT `project_team_members_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_team_members` ADD CONSTRAINT `project_team_members_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_teams` ADD CONSTRAINT `project_teams_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `syllabus_weeks` ADD CONSTRAINT `syllabus_weeks_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `flashcard_set_public_tokens` ADD CONSTRAINT `flashcard_set_public_tokens_set_id_flashcard_sets_id_fk` FOREIGN KEY (`set_id`) REFERENCES `flashcard_sets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `flashcard_sets` ADD CONSTRAINT `flashcard_sets_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `flashcard_sets` ADD CONSTRAINT `flashcard_sets_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `flashcards` ADD CONSTRAINT `flashcards_set_id_flashcard_sets_id_fk` FOREIGN KEY (`set_id`) REFERENCES `flashcard_sets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `published_flashcard_sets` ADD CONSTRAINT `published_flashcard_sets_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `published_flashcard_sets` ADD CONSTRAINT `published_flashcard_sets_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `published_flashcards` ADD CONSTRAINT `published_flashcards_set_id_published_flashcard_sets_id_fk` FOREIGN KEY (`set_id`) REFERENCES `published_flashcard_sets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `licenses` ADD CONSTRAINT `licenses_issued_by_super_admins_id_fk` FOREIGN KEY (`issued_by`) REFERENCES `super_admins`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `licenses` ADD CONSTRAINT `licenses_supersedes_license_id_licenses_id_fk` FOREIGN KEY (`supersedes_license_id`) REFERENCES `licenses`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `billing_invoice_lines` ADD CONSTRAINT `billing_invoice_lines_invoice_id_billing_invoices_id_fk` FOREIGN KEY (`invoice_id`) REFERENCES `billing_invoices`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `billing_invoices` ADD CONSTRAINT `billing_invoices_license_id_licenses_id_fk` FOREIGN KEY (`license_id`) REFERENCES `licenses`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `billing_invoices` ADD CONSTRAINT `billing_invoices_credit_note_of_id_billing_invoices_id_fk` FOREIGN KEY (`credit_note_of_id`) REFERENCES `billing_invoices`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `billing_invoices` ADD CONSTRAINT `billing_invoices_issued_by_super_admins_id_fk` FOREIGN KEY (`issued_by`) REFERENCES `super_admins`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_keys` ADD CONSTRAINT `api_keys_universityId_universities_id_fk` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_keys` ADD CONSTRAINT `api_keys_facultyId_faculties_id_fk` FOREIGN KEY (`facultyId`) REFERENCES `faculties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_change_subscriptions` ADD CONSTRAINT `api_change_subscriptions_api_key_id_api_keys_id_fk` FOREIGN KEY (`api_key_id`) REFERENCES `api_keys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_contract_changes` ADD CONSTRAINT `api_contract_changes_version_id_api_contract_versions_id_fk` FOREIGN KEY (`version_id`) REFERENCES `api_contract_versions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_exceptions` ADD CONSTRAINT `data_quality_exceptions_run_id_data_quality_runs_id_fk` FOREIGN KEY (`run_id`) REFERENCES `data_quality_runs`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_exceptions` ADD CONSTRAINT `data_quality_exceptions_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_exceptions` ADD CONSTRAINT `data_quality_exceptions_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_runs` ADD CONSTRAINT `data_quality_runs_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_runs` ADD CONSTRAINT `data_quality_runs_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_remediation_items` ADD CONSTRAINT `fk_dqri_run` FOREIGN KEY (`run_id`) REFERENCES `data_quality_remediation_runs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_remediation_items` ADD CONSTRAINT `fk_dqri_exception` FOREIGN KEY (`exception_id`) REFERENCES `data_quality_exceptions`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_remediation_runs` ADD CONSTRAINT `data_quality_remediation_runs_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_quality_remediation_runs` ADD CONSTRAINT `data_quality_remediation_runs_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `department_quota_allocations` ADD CONSTRAINT `department_quota_allocations_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resource_booking_equipment` ADD CONSTRAINT `resource_booking_equipment_booking_id_resource_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `resource_bookings`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resource_booking_equipment` ADD CONSTRAINT `resource_booking_equipment_resource_id_resources_id_fk` FOREIGN KEY (`resource_id`) REFERENCES `resources`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resource_bookings` ADD CONSTRAINT `resource_bookings_room_id_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resource_bookings` ADD CONSTRAINT `resource_bookings_resource_id_resources_id_fk` FOREIGN KEY (`resource_id`) REFERENCES `resources`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resources` ADD CONSTRAINT `resources_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `room_equipment` ADD CONSTRAINT `room_equipment_room_id_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `rooms` ADD CONSTRAINT `rooms_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_connectors` ADD CONSTRAINT `sis_connectors_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_entity_mappings` ADD CONSTRAINT `sis_entity_mappings_connector_id_sis_connectors_id_fk` FOREIGN KEY (`connector_id`) REFERENCES `sis_connectors`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_sync_conflicts` ADD CONSTRAINT `sis_sync_conflicts_connector_id_sis_connectors_id_fk` FOREIGN KEY (`connector_id`) REFERENCES `sis_connectors`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_sync_conflicts` ADD CONSTRAINT `sis_sync_conflicts_run_id_sis_sync_runs_id_fk` FOREIGN KEY (`run_id`) REFERENCES `sis_sync_runs`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_sync_items` ADD CONSTRAINT `sis_sync_items_run_id_sis_sync_runs_id_fk` FOREIGN KEY (`run_id`) REFERENCES `sis_sync_runs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sis_sync_runs` ADD CONSTRAINT `sis_sync_runs_connector_id_sis_connectors_id_fk` FOREIGN KEY (`connector_id`) REFERENCES `sis_connectors`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `outbox_events` ADD CONSTRAINT `outbox_events_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `outbox_events` ADD CONSTRAINT `outbox_events_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_deliveries` ADD CONSTRAINT `webhook_deliveries_outbox_event_id_outbox_events_id_fk` FOREIGN KEY (`outbox_event_id`) REFERENCES `outbox_events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_deliveries` ADD CONSTRAINT `webhook_deliveries_endpoint_id_webhook_endpoints_id_fk` FOREIGN KEY (`endpoint_id`) REFERENCES `webhook_endpoints`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_endpoints` ADD CONSTRAINT `webhook_endpoints_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_endpoints` ADD CONSTRAINT `webhook_endpoints_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_subscriptions` ADD CONSTRAINT `webhook_subscriptions_endpoint_id_webhook_endpoints_id_fk` FOREIGN KEY (`endpoint_id`) REFERENCES `webhook_endpoints`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `course_designs` ADD CONSTRAINT `course_designs_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `course_designs` ADD CONSTRAINT `course_designs_draft_assistant_id_assistants_id_fk` FOREIGN KEY (`draft_assistant_id`) REFERENCES `assistants`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `release_calendar_entries` ADD CONSTRAINT `release_calendar_entries_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculty_content_collection_items` ADD CONSTRAINT `fk_fcci_collection` FOREIGN KEY (`collection_id`) REFERENCES `faculty_content_collections`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculty_content_collection_items` ADD CONSTRAINT `fk_fcci_reference` FOREIGN KEY (`reference_id`) REFERENCES `faculty_content_references`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculty_content_reference_taxonomies` ADD CONSTRAINT `fk_fcrt_reference` FOREIGN KEY (`reference_id`) REFERENCES `faculty_content_references`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `faculty_content_reference_taxonomies` ADD CONSTRAINT `fk_fcrt_taxonomy` FOREIGN KEY (`taxonomy_id`) REFERENCES `faculty_content_taxonomies`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_usage_alerts` ADD CONSTRAINT `api_usage_alerts_api_key_id_api_keys_id_fk` FOREIGN KEY (`api_key_id`) REFERENCES `api_keys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_usage_hourly` ADD CONSTRAINT `api_usage_hourly_api_key_id_api_keys_id_fk` FOREIGN KEY (`api_key_id`) REFERENCES `api_keys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_usage_hourly` ADD CONSTRAINT `api_usage_hourly_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_usage_hourly` ADD CONSTRAINT `api_usage_hourly_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `api_usage_quotas` ADD CONSTRAINT `api_usage_quotas_api_key_id_api_keys_id_fk` FOREIGN KEY (`api_key_id`) REFERENCES `api_keys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_login_events_user_created` ON `login_events` (`user_id`,`role`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_login_events_created` ON `login_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_user` ON `refresh_tokens` (`user_id`,`role`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_family` ON `refresh_tokens` (`user_id`,`role`,`family_id`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_expires` ON `refresh_tokens` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_sessions_qr_token` ON `sessions` (`qrToken`);--> statement-breakpoint
CREATE INDEX `idx_sessions_subject_number` ON `sessions` (`subject_id`,`sessionNumber`);--> statement-breakpoint
CREATE INDEX `idx_sessions_subject_assistant_number` ON `sessions` (`subject_id`,`assistant_id`,`sessionNumber`);--> statement-breakpoint
CREATE INDEX `idx_sessions_subject_type_assistant` ON `sessions` (`subject_id`,`sessionType`,`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_sessions_active_expires` ON `sessions` (`subject_id`,`isActive`,`qrExpiresAt`);--> statement-breakpoint
CREATE INDEX `idx_sessions_subject_created_at` ON `sessions` (`subject_id`,`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_sessions_subject_last_opened` ON `sessions` (`subject_id`,`lastOpenedAt`);--> statement-breakpoint
CREATE INDEX `idx_student_subjects_subject_student` ON `student_subjects` (`subject_id`,`student_id`);--> statement-breakpoint
CREATE INDEX `idx_student_subjects_student_id` ON `student_subjects` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_student_subjects_enrolled` ON `student_subjects` (`subject_id`,`enrolledAt` desc);--> statement-breakpoint
CREATE INDEX `idx_subject_assistants_assistant` ON `subject_assistants` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_subjects_assistant_active` ON `subjects` (`assistant_id`,`isActive`);--> statement-breakpoint
CREATE INDEX `idx_subjects_sort_order` ON `subjects` (`assistant_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_attendance_summaries_subject` ON `attendance_summaries` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_attendance_summaries_student_year` ON `attendance_summaries` (`student_id`,`academic_year`);--> statement-breakpoint
CREATE INDEX `idx_attendances_session_stats` ON `attendances` (`session_id`,`student_id`,`recordedAt`);--> statement-breakpoint
CREATE INDEX `attendances_idx_student_id_recordedat` ON `attendances` (`student_id`,`recordedAt` desc);--> statement-breakpoint
CREATE INDEX `idx_attendances_recorded_at` ON `attendances` (`recordedAt` desc);--> statement-breakpoint
CREATE INDEX `idx_score_cells_row` ON `score_cells` (`row_id`);--> statement-breakpoint
CREATE INDEX `idx_score_cells_column` ON `score_cells` (`column_id`);--> statement-breakpoint
CREATE INDEX `idx_score_columns_sheet` ON `score_columns` (`sheet_id`);--> statement-breakpoint
CREATE INDEX `idx_score_rows_sheet` ON `score_rows` (`sheet_id`);--> statement-breakpoint
CREATE INDEX `idx_score_rows_student_id` ON `score_rows` (`studentId`);--> statement-breakpoint
CREATE INDEX `idx_score_sheets_subject` ON `score_sheets` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_score_sheets_assistant` ON `score_sheets` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_sheet_versions_sheet` ON `sheet_versions` (`sheet_id`,`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_form_questions_form` ON `form_questions` (`form_id`);--> statement-breakpoint
CREATE INDEX `idx_form_responses_form` ON `form_responses` (`form_id`);--> statement-breakpoint
CREATE INDEX `idx_form_responses_form_submitted` ON `form_responses` (`form_id`,`submittedAt`);--> statement-breakpoint
CREATE INDEX `idx_form_shares_assistant` ON `form_shares` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_forms_assistant` ON `forms` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_forms_subject` ON `forms` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_forms_created_at` ON `forms` (`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_notification_preferences_student_in_app` ON `notification_preferences` (`recipient_id`,`recipient_role`,`channel`,`enabled`);--> statement-breakpoint
CREATE INDEX `idx_notif_read_student` ON `notification_reads` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_notif_subject` ON `notifications` (`subject_id`,`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_notif_target` ON `notifications` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `idx_poll_options_post` ON `poll_options` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_attachments_post` ON `post_attachments` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_templates_assistant` ON `post_templates` (`assistant_id`,`name`);--> statement-breakpoint
CREATE INDEX `idx_post_templates_subject` ON `post_templates` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_posts_subject` ON `posts` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_posts_subject_created` ON `posts` (`subject_id`,`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_posts_subject_pinned` ON `posts` (`subject_id`,`pinned_at` desc,`createdAt` desc);--> statement-breakpoint
CREATE INDEX `idx_posts_assistant` ON `posts` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_posts_publish_at` ON `posts` (`publish_at`);--> statement-breakpoint
CREATE INDEX `idx_material_attachments_material` ON `material_attachments` (`material_id`);--> statement-breakpoint
CREATE INDEX `idx_material_public_tokens_material` ON `material_public_tokens` (`material_id`);--> statement-breakpoint
CREATE INDEX `idx_materials_subject` ON `materials` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_materials_subject_folder` ON `materials` (`subject_id`,`folder`);--> statement-breakpoint
CREATE INDEX `idx_materials_assistant` ON `materials` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_materials_publish_at` ON `materials` (`publish_at`);--> statement-breakpoint
CREATE INDEX `idx_activity_attachments_activity` ON `activity_attachments` (`activity_id`);--> statement-breakpoint
CREATE INDEX `idx_activity_submissions_activity` ON `activity_submissions` (`activity_id`);--> statement-breakpoint
CREATE INDEX `idx_attempt_answers_attempt` ON `attempt_answers` (`attempt_id`);--> statement-breakpoint
CREATE INDEX `idx_practical_activities_subject` ON `practical_activities` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_question_bank_subjects_subject` ON `question_bank_subjects` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_question_banks_subject` ON `question_banks` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_question_banks_assistant` ON `question_banks` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_question_options_question` ON `question_options` (`question_id`);--> statement-breakpoint
CREATE INDEX `idx_question_tag_assignments_question` ON `question_tag_assignments` (`question_id`);--> statement-breakpoint
CREATE INDEX `idx_question_tag_assignments_tag` ON `question_tag_assignments` (`tag_id`);--> statement-breakpoint
CREATE INDEX `idx_question_tags_bank` ON `question_tags` (`bank_id`);--> statement-breakpoint
CREATE INDEX `idx_questions_bank` ON `questions` (`bank_id`);--> statement-breakpoint
CREATE INDEX `idx_quiz_attempts_student` ON `quiz_attempts` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_quiz_attempts_submitted_at` ON `quiz_attempts` (`submittedAt`);--> statement-breakpoint
CREATE INDEX `idx_quiz_questions_quiz` ON `quiz_questions` (`quiz_id`);--> statement-breakpoint
CREATE INDEX `idx_quiz_team_windows_quiz` ON `quiz_team_windows` (`quiz_id`);--> statement-breakpoint
CREATE INDEX `idx_quiz_team_windows_team` ON `quiz_team_windows` (`team_id`);--> statement-breakpoint
CREATE INDEX `idx_quizzes_opens_closes` ON `quizzes` (`subject_id`,`opensAt`,`closesAt`);--> statement-breakpoint
CREATE INDEX `idx_submission_files_submission` ON `submission_files` (`submission_id`);--> statement-breakpoint
CREATE INDEX `idx_submission_files_hash` ON `submission_files` (`contentHash`);--> statement-breakpoint
CREATE INDEX `idx_assistant_todos_assistant` ON `assistant_todos` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_news_posts_published` ON `news_posts` (`is_published`,`published_at`);--> statement-breakpoint
CREATE INDEX `idx_news_posts_created_at` ON `news_posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_faculty_created` ON `audit_logs` (`faculty_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_actor_created` ON `audit_logs` (`actor_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_created_at` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_drafts_expires_at` ON `content_drafts` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_ohb_slot` ON `office_hours_bookings` (`slot_id`);--> statement-breakpoint
CREATE INDEX `idx_ohb_student` ON `office_hours_bookings` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_ohs_assistant` ON `office_hours_slots` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_ohs_subject` ON `office_hours_slots` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_ohs_starts` ON `office_hours_slots` (`starts_at`);--> statement-breakpoint
CREATE INDEX `idx_activity_logs_assistant` ON `activity_logs` (`assistant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_document_folders_subject` ON `document_folders` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_document_folders_parent` ON `document_folders` (`parent_id`);--> statement-breakpoint
CREATE INDEX `idx_document_folders_assistant` ON `document_folders` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_document_shares_assistant` ON `document_shares` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_document_templates_faculty` ON `document_templates` (`faculty_id`);--> statement-breakpoint
CREATE INDEX `idx_documents_subject` ON `documents` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_documents_folder` ON `documents` (`folder_id`);--> statement-breakpoint
CREATE INDEX `idx_documents_owner` ON `documents` (`owner_assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_documents_editing_expires` ON `documents` (`editing_expires_at`);--> statement-breakpoint
CREATE INDEX `idx_deck_folders_subject` ON `deck_folders` (`subject_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_deck_folders_parent` ON `deck_folders` (`parent_id`);--> statement-breakpoint
CREATE INDEX `idx_deck_folders_assistant` ON `deck_folders` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_deck_shares_assistant` ON `deck_shares` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_decks_subject` ON `decks` (`subject_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_decks_folder` ON `decks` (`folder_id`);--> statement-breakpoint
CREATE INDEX `idx_decks_owner` ON `decks` (`owner_assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_decks_editing_expires` ON `decks` (`editing_expires_at`);--> statement-breakpoint
CREATE INDEX `idx_exam_eligibility_term` ON `exam_eligibility_conditions` (`exam_term_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_paper_packages_subject` ON `exam_paper_packages` (`subject_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_exam_paper_packages_term` ON `exam_paper_packages` (`exam_term_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_paper_questions_package` ON `exam_paper_questions` (`package_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_paper_variants_package` ON `exam_paper_variants` (`package_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_registrations_student` ON `exam_registrations` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_seats_term` ON `exam_seat_assignments` (`exam_term_id`);--> statement-breakpoint
CREATE INDEX `idx_exam_terms_subject` ON `exam_terms` (`subject_id`,`exam_at`);--> statement-breakpoint
CREATE INDEX `idx_project_team_members_team` ON `project_team_members` (`team_id`);--> statement-breakpoint
CREATE INDEX `idx_project_team_members_student` ON `project_team_members` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_project_teams_subject` ON `project_teams` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_syllabus_weeks_subject` ON `syllabus_weeks` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_flashcard_set_tokens_set` ON `flashcard_set_public_tokens` (`set_id`);--> statement-breakpoint
CREATE INDEX `idx_flashcard_sets_subject` ON `flashcard_sets` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_flashcard_sets_student` ON `flashcard_sets` (`student_id`);--> statement-breakpoint
CREATE INDEX `idx_flashcards_set` ON `flashcards` (`set_id`);--> statement-breakpoint
CREATE INDEX `idx_published_flashcard_sets_subject` ON `published_flashcard_sets` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_published_flashcard_sets_assistant` ON `published_flashcard_sets` (`assistant_id`);--> statement-breakpoint
CREATE INDEX `idx_published_flashcards_set` ON `published_flashcards` (`set_id`);--> statement-breakpoint
CREATE INDEX `idx_licenses_status_plan` ON `licenses` (`status`,`plan`);--> statement-breakpoint
CREATE INDEX `idx_licenses_bound` ON `licenses` (`bound_type`,`bound_id`);--> statement-breakpoint
CREATE INDEX `idx_licenses_expires` ON `licenses` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_invoice_lines_invoice` ON `billing_invoice_lines` (`invoice_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_status` ON `billing_invoices` (`status`);--> statement-breakpoint
CREATE INDEX `idx_invoices_license` ON `billing_invoices` (`license_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_bound` ON `billing_invoices` (`bound_type`,`bound_id`);--> statement-breakpoint
CREATE INDEX `idx_api_keys_university` ON `api_keys` (`universityId`);--> statement-breakpoint
CREATE INDEX `idx_api_keys_faculty` ON `api_keys` (`facultyId`);--> statement-breakpoint
CREATE INDEX `idx_api_contract_changes_version` ON `api_contract_changes` (`version_id`);--> statement-breakpoint
CREATE INDEX `idx_api_contract_versions_status_release` ON `api_contract_versions` (`status`,`release_at`);--> statement-breakpoint
CREATE INDEX `idx_data_quality_exceptions_scope_status` ON `data_quality_exceptions` (`university_id`,`faculty_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_data_quality_exceptions_run` ON `data_quality_exceptions` (`run_id`);--> statement-breakpoint
CREATE INDEX `idx_data_quality_runs_scope_started` ON `data_quality_runs` (`university_id`,`faculty_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `idx_data_quality_runs_status` ON `data_quality_runs` (`status`);--> statement-breakpoint
CREATE INDEX `idx_dq_remediation_items_run_status` ON `data_quality_remediation_items` (`run_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_dq_remediation_items_exception` ON `data_quality_remediation_items` (`exception_id`);--> statement-breakpoint
CREATE INDEX `idx_dq_remediation_runs_scope_created` ON `data_quality_remediation_runs` (`university_id`,`faculty_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_dq_remediation_runs_status` ON `data_quality_remediation_runs` (`status`);--> statement-breakpoint
CREATE INDEX `idx_dq_remediation_runs_status_lease` ON `data_quality_remediation_runs` (`status`,`lease_until`);--> statement-breakpoint
CREATE INDEX `idx_oauth_grants_user` ON `oauth_grants` (`user_id`,`role`);--> statement-breakpoint
CREATE INDEX `idx_usage_snapshots_bound_captured` ON `usage_snapshots` (`bound_type`,`bound_id`,`captured_at`);--> statement-breakpoint
CREATE INDEX `idx_rbe_booking` ON `resource_booking_equipment` (`booking_id`);--> statement-breakpoint
CREATE INDEX `idx_rbe_resource` ON `resource_booking_equipment` (`resource_id`);--> statement-breakpoint
CREATE INDEX `idx_rb_resource` ON `resource_bookings` (`resource_id`);--> statement-breakpoint
CREATE INDEX `idx_rb_resource_status_time` ON `resource_bookings` (`resource_id`,`status`,`start_time`);--> statement-breakpoint
CREATE INDEX `idx_rb_room` ON `resource_bookings` (`room_id`);--> statement-breakpoint
CREATE INDEX `idx_rb_room_status_time` ON `resource_bookings` (`room_id`,`status`,`start_time`);--> statement-breakpoint
CREATE INDEX `idx_rb_booked_by` ON `resource_bookings` (`booked_by_user_id`,`booked_by_role`);--> statement-breakpoint
CREATE INDEX `idx_rb_status` ON `resource_bookings` (`status`);--> statement-breakpoint
CREATE INDEX `idx_resources_faculty` ON `resources` (`faculty_id`);--> statement-breakpoint
CREATE INDEX `idx_resources_faculty_active` ON `resources` (`faculty_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_room_equipment_room` ON `room_equipment` (`room_id`);--> statement-breakpoint
CREATE INDEX `idx_rooms_faculty` ON `rooms` (`faculty_id`);--> statement-breakpoint
CREATE INDEX `idx_rooms_faculty_active` ON `rooms` (`faculty_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_sis_connectors_faculty_active` ON `sis_connectors` (`faculty_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_sis_entity_mappings_connector_entity` ON `sis_entity_mappings` (`connector_id`,`entity_type`);--> statement-breakpoint
CREATE INDEX `idx_sis_sync_conflicts_connector_status` ON `sis_sync_conflicts` (`connector_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_sis_sync_items_run` ON `sis_sync_items` (`run_id`);--> statement-breakpoint
CREATE INDEX `idx_sis_sync_runs_connector_created` ON `sis_sync_runs` (`connector_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_outbox_events_pending` ON `outbox_events` (`published_at`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_webhook_deliveries_queue` ON `webhook_deliveries` (`status`,`next_attempt_at`,`locked_until`);--> statement-breakpoint
CREATE INDEX `idx_webhook_deliveries_endpoint_created` ON `webhook_deliveries` (`endpoint_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_webhook_endpoints_scope_active` ON `webhook_endpoints` (`university_id`,`faculty_id`,`active`);--> statement-breakpoint
CREATE INDEX `idx_webhook_subscriptions_event_active` ON `webhook_subscriptions` (`event_type`,`active`);--> statement-breakpoint
CREATE INDEX `idx_course_designs_draft_updated` ON `course_designs` (`draft_updated_at`);--> statement-breakpoint
CREATE INDEX `idx_academic_calendar_blackouts_scope_dates` ON `academic_calendar_blackouts` (`scope_type`,`scope_id`,`starts_at`,`ends_at`);--> statement-breakpoint
CREATE INDEX `idx_academic_calendar_categories_faculty` ON `academic_calendar_categories` (`faculty_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_academic_calendar_periods_scope_dates` ON `academic_calendar_periods` (`scope_type`,`scope_id`,`starts_at`,`ends_at`);--> statement-breakpoint
CREATE INDEX `idx_release_calendar_subject_release_at` ON `release_calendar_entries` (`subject_id`,`release_at`);--> statement-breakpoint
CREATE INDEX `idx_release_calendar_release_at` ON `release_calendar_entries` (`release_at`);--> statement-breakpoint
CREATE INDEX `idx_faculty_content_collection_items_reference` ON `faculty_content_collection_items` (`reference_id`,`collection_id`);--> statement-breakpoint
CREATE INDEX `idx_faculty_content_collection_scope` ON `faculty_content_collections` (`faculty_id`,`state`,`scope`,`subject_id`,`updated_at` desc);--> statement-breakpoint
CREATE INDEX `idx_faculty_content_reference_taxonomies_taxonomy` ON `faculty_content_reference_taxonomies` (`taxonomy_id`,`reference_id`);--> statement-breakpoint
CREATE INDEX `idx_faculty_content_reference_filter` ON `faculty_content_references` (`faculty_id`,`content_type`,`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_faculty_content_taxonomy_scope` ON `faculty_content_taxonomies` (`faculty_id`,`kind`,`archived_at`);--> statement-breakpoint
CREATE INDEX `idx_api_usage_alerts_key_created` ON `api_usage_alerts` (`api_key_id`,`created_at` desc);--> statement-breakpoint
CREATE INDEX `idx_api_usage_alerts_unacknowledged` ON `api_usage_alerts` (`acknowledged_at`,`created_at` desc);--> statement-breakpoint
CREATE INDEX `idx_api_usage_hourly_scope_time` ON `api_usage_hourly` (`university_id`,`faculty_id`,`bucket_start` desc);--> statement-breakpoint
CREATE INDEX `idx_api_usage_hourly_key_time` ON `api_usage_hourly` (`api_key_id`,`bucket_start` desc);--> statement-breakpoint
CREATE INDEX `idx_api_usage_hourly_operation_time` ON `api_usage_hourly` (`operation_id`,`bucket_start` desc);
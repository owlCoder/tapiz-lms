-- Phase-0 rehearsal schema only: metadata-derived, no data or runtime migrations.

-- Defaults are omitted; this DDL is not an application-ready MySQL schema.

-- DATETIME(6) values are UTC instants; set the connection/session time zone to +00:00.

SET time_zone = '+00:00';

CREATE TABLE `super_admins` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(320) NOT NULL,
  `password_hash` LONGTEXT NOT NULL,
  `first_name` LONGTEXT NOT NULL,
  `last_name` LONGTEXT NOT NULL,
  `two_factor_enabled` TINYINT(1) NULL,
  `two_factor_method` LONGTEXT NULL,
  `totp_secret` LONGTEXT NULL,
  `totp_recovery_codes` LONGTEXT NULL,
  `last_login_at` DATETIME(6) NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `super_admins_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `webauthn_credentials` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `role` VARCHAR(20) NOT NULL,
  `credential_id` VARCHAR(1024) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `public_key` LONGTEXT NOT NULL,
  `counter` BIGINT NOT NULL,
  `aaguid` VARCHAR(36) NULL,
  `label` VARCHAR(100) NOT NULL,
  `device_type` VARCHAR(32) NULL,
  `backed_up` TINYINT(1) NOT NULL,
  `transports` LONGTEXT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `last_used_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `webauthn_credentials_credential_id_unique` (`credential_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `licenses` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `key` VARCHAR(32) NOT NULL,
  `plan` VARCHAR(32) NOT NULL,
  `status` VARCHAR(24) NOT NULL,
  `max_subjects` INT NULL,
  `max_storage_bytes` BIGINT NULL,
  `bound_type` VARCHAR(24) NULL,
  `bound_id` INT NULL,
  `issued_to_email` LONGTEXT NULL,
  `notes` LONGTEXT NULL,
  `discount_note` LONGTEXT NULL,
  `is_trial` TINYINT(1) NOT NULL,
  `trial_days` INT NULL,
  `issued_by` INT NULL,
  `issued_at` DATETIME(6) NOT NULL,
  `activated_at` DATETIME(6) NULL,
  `expires_at` DATETIME(6) NULL,
  `last_reminder_sent_at` DATETIME(6) NULL,
  `revoked_at` DATETIME(6) NULL,
  `revoked_reason` LONGTEXT NULL,
  `supersedes_license_id` INT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_licenses_bound` (`bound_type`, `bound_id`),
  KEY `idx_licenses_expires` (`expires_at`),
  KEY `idx_licenses_status_plan` (`status`, `plan`),
  UNIQUE KEY `licenses_key_unique` (`key`),
  CONSTRAINT `licenses_supersedes_license_id_licenses_id_fk` FOREIGN KEY (`supersedes_license_id`) REFERENCES `licenses` (`id`) ON DELETE SET NULL,
  CONSTRAINT `licenses_issued_by_super_admins_id_fk` FOREIGN KEY (`issued_by`) REFERENCES `super_admins` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `universities` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `short_name` LONGTEXT NOT NULL,
  `city` LONGTEXT NULL,
  `country` LONGTEXT NULL,
  `contact_email` LONGTEXT NULL,
  `website` LONGTEXT NULL,
  `plan` LONGTEXT NOT NULL,
  `license_active` TINYINT(1) NULL,
  `license_id` INT NULL,
  `license_expires_at` DATETIME(6) NULL,
  `license_updated_at` DATETIME(6) NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  `byos_storage_enabled` TINYINT(1) NULL,
  `byos_storage_provider_id` LONGTEXT NULL,
  `notification_retention_months` INT NULL,
  `activity_log_retention_months` INT NULL,
  `audit_log_retention_months` INT NULL,
  `office_hours_retention_months` INT NULL,
  `quiz_attempt_payload_retention_months` INT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `universities_license_id_licenses_id_fk` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `faculties` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `university_id` INT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `short_name` LONGTEXT NOT NULL,
  `city` LONGTEXT NULL,
  `contact_email` LONGTEXT NULL,
  `website` LONGTEXT NULL,
  `plan` LONGTEXT NOT NULL,
  `license_active` TINYINT(1) NULL,
  `license_id` INT NULL,
  `license_expires_at` DATETIME(6) NULL,
  `license_updated_at` DATETIME(6) NULL,
  `is_active` TINYINT(1) NULL,
  `logo_url` LONGTEXT NULL,
  `created_at` DATETIME(6) NULL,
  `byos_storage_enabled` TINYINT(1) NULL,
  `byos_storage_provider_id` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `faculties_license_id_licenses_id_fk` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`) ON DELETE SET NULL,
  CONSTRAINT `faculties_university_id_universities_id_fk` FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `departments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `faculty_id` INT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `short_name` LONGTEXT NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `departments_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `faculty_managers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `faculty_id` INT NOT NULL,
  `email` VARCHAR(320) NOT NULL,
  `password_hash` LONGTEXT NOT NULL,
  `first_name` LONGTEXT NOT NULL,
  `last_name` LONGTEXT NOT NULL,
  `two_factor_enabled` TINYINT(1) NULL,
  `two_factor_method` LONGTEXT NULL,
  `totp_secret` LONGTEXT NULL,
  `totp_recovery_codes` LONGTEXT NULL,
  `last_login_at` DATETIME(6) NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `faculty_managers_email_unique` (`email`),
  CONSTRAINT `phase0_faculty_managers_faculty_id_faculties` FOREIGN KEY (`faculty_id`) REFERENCES `faculties` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `students` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `smer` VARCHAR(10) NOT NULL,
  `indexNumber` INT NOT NULL,
  `enrollmentYear` INT NOT NULL,
  `lastName` VARCHAR(100) NOT NULL,
  `firstName` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `passwordHash` LONGTEXT NOT NULL,
  `grupa` SMALLINT NULL,
  `isActive` TINYINT(1) NOT NULL,
  `isApproved` TINYINT(1) NOT NULL,
  `twoFactorEnabled` TINYINT(1) NOT NULL,
  `twoFactorMethod` VARCHAR(10) NOT NULL,
  `totpSecret` LONGTEXT NULL,
  `totpRecoveryCodes` LONGTEXT NULL,
  `createdAt` DATETIME(6) NOT NULL,
  `universityId` INT NULL,
  `facultyId` INT NULL,
  `allowDuplicateIndex` TINYINT(1) NOT NULL,
  `notifications_snoozed_until` DATETIME(6) NULL,
  `digestCadence` VARCHAR(10) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `students_email_unique` (`email`),
  CONSTRAINT `phase0_students_facultyId_faculties` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`),
  CONSTRAINT `phase0_students_universityId_universities` FOREIGN KEY (`universityId`) REFERENCES `universities` (`id`),
  `__unique_student_enrollment_guard` TINYINT GENERATED ALWAYS AS (CASE WHEN `allowDuplicateIndex` = 0 THEN 1 ELSE NULL END) STORED,
  UNIQUE KEY `unique_student_enrollment` (`smer`, `indexNumber`, `enrollmentYear`, `__unique_student_enrollment_guard`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `study_programs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `faculty_id` INT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `short_name` VARCHAR(20) NOT NULL,
  `full_name` LONGTEXT NULL,
  `english_name` LONGTEXT NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `study_programs_faculty_id_faculties_id_fk` FOREIGN KEY (`faculty_id`) REFERENCES `faculties` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `chairs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `department_id` INT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `short_name` LONGTEXT NULL,
  `is_active` TINYINT(1) NULL,
  `created_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `chairs_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `assistants` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(150) NOT NULL,
  `passwordHash` LONGTEXT NOT NULL,
  `firstName` VARCHAR(100) NOT NULL,
  `lastName` VARCHAR(100) NOT NULL,
  `isActive` TINYINT(1) NOT NULL,
  `lastLoginAt` DATETIME(6) NULL,
  `twoFactorEnabled` TINYINT(1) NOT NULL,
  `twoFactorMethod` VARCHAR(10) NOT NULL,
  `totpSecret` LONGTEXT NULL,
  `totpRecoveryCodes` LONGTEXT NULL,
  `createdAt` DATETIME(6) NOT NULL,
  `universityId` INT NULL,
  `facultyId` INT NULL,
  `departmentId` INT NULL,
  `chairId` INT NULL,
  `sessionSummaryEmailEnabled` TINYINT(1) NOT NULL,
  `weeklyDigestEmailEnabled` TINYINT(1) NOT NULL,
  `digestCadence` VARCHAR(10) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `assistants_email_unique` (`email`),
  CONSTRAINT `phase0_assistants_chairId_chairs` FOREIGN KEY (`chairId`) REFERENCES `chairs` (`id`) ON DELETE SET NULL,
  CONSTRAINT `phase0_assistants_departmentId_departments` FOREIGN KEY (`departmentId`) REFERENCES `departments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `phase0_assistants_facultyId_faculties` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`),
  CONSTRAINT `phase0_assistants_universityId_universities` FOREIGN KEY (`universityId`) REFERENCES `universities` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `subjects` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `academic_year` VARCHAR(9) NOT NULL,
  `sort_order` INT NOT NULL,
  `absenceThreshold` INT NOT NULL,
  `sessionTypeLimits` JSON NOT NULL,
  `minAttendancePct` INT NULL,
  `qr_rotate_interval_sec` INT NULL,
  `isActive` TINYINT(1) NOT NULL,
  `allowSelfEnrollment` TINYINT(1) NOT NULL,
  `enrollCode` VARCHAR(12) NULL,
  `smer` VARCHAR(10) NOT NULL,
  `createdAt` DATETIME(6) NOT NULL,
  `assistant_id` INT NOT NULL,
  `department_id` INT NULL,
  `study_program_id` INT NULL,
  `weekly_hours` JSON NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_subjects_assistant_active` (`assistant_id`, `isActive`),
  KEY `idx_subjects_sort_order` (`assistant_id`, `sort_order`),
  UNIQUE KEY `uq_subjects_code_year_smer` (`code`, `academic_year`, `smer`),
  UNIQUE KEY `uq_subjects_enroll_code` (`enrollCode`),
  CONSTRAINT `subjects_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants` (`id`),
  CONSTRAINT `subjects_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL,
  CONSTRAINT `subjects_study_program_id_study_programs_id_fk` FOREIGN KEY (`study_program_id`) REFERENCES `study_programs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `score_sheets` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL,
  `academicYear` VARCHAR(20) NOT NULL,
  `isActive` TINYINT(1) NOT NULL,
  `is_locked` TINYINT(1) NOT NULL,
  `createdAt` DATETIME(6) NOT NULL,
  `updatedAt` DATETIME(6) NOT NULL,
  `subject_id` INT NOT NULL,
  `assistant_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_score_sheets_assistant` (`assistant_id`),
  KEY `idx_score_sheets_subject` (`subject_id`),
  CONSTRAINT `score_sheets_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants` (`id`),
  CONSTRAINT `score_sheets_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `student_subjects` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `student_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `enrolledAt` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_student_subjects_enrolled` (`subject_id`, `enrolledAt`),
  KEY `idx_student_subjects_student_id` (`student_id`),
  KEY `idx_student_subjects_subject_student` (`subject_id`, `student_id`),
  UNIQUE KEY `student_subjects_student_subject_unique` (`student_id`, `subject_id`),
  CONSTRAINT `student_subjects_student_id_students_id_fk` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  CONSTRAINT `student_subjects_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `subject_assistants` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `subject_id` INT NOT NULL,
  `assistant_id` INT NOT NULL,
  `assignedAt` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_subject_assistants_assistant` (`assistant_id`),
  UNIQUE KEY `subject_assistants_subject_id_assistant_id_key` (`subject_id`, `assistant_id`),
  CONSTRAINT `subject_assistants_assistant_id_assistants_id_fk` FOREIGN KEY (`assistant_id`) REFERENCES `assistants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `subject_assistants_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `score_columns` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `type` VARCHAR(20) NOT NULL,
  `formula` VARCHAR(500) NULL,
  `position` INT NOT NULL,
  `maxPoints` DOUBLE NULL,
  `passThreshold` DOUBLE NULL,
  `isHidden` TINYINT(1) NOT NULL,
  `student_visible` TINYINT(1) NOT NULL,
  `release_at` DATETIME(6) NULL,
  `sheet_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_score_columns_sheet` (`sheet_id`),
  CONSTRAINT `score_columns_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `score_rows` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `position` INT NOT NULL,
  `studentId` INT NULL,
  `studentName` VARCHAR(150) NULL,
  `indexNumber` VARCHAR(30) NULL,
  `transferredFromYear` VARCHAR(20) NULL,
  `sheet_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_score_rows_sheet` (`sheet_id`),
  KEY `idx_score_rows_student_id` (`studentId`),
  CONSTRAINT `score_rows_sheet_id_score_sheets_id_fk` FOREIGN KEY (`sheet_id`) REFERENCES `score_sheets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE `score_cells` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `value` VARCHAR(500) NULL,
  `row_id` INT NOT NULL,
  `column_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_score_cells_column` (`column_id`),
  KEY `idx_score_cells_row` (`row_id`),
  UNIQUE KEY `score_cells_row_id_column_id_key` (`row_id`, `column_id`),
  CONSTRAINT `score_cells_column_id_score_columns_id_fk` FOREIGN KEY (`column_id`) REFERENCES `score_columns` (`id`) ON DELETE CASCADE,
  CONSTRAINT `score_cells_row_id_score_rows_id_fk` FOREIGN KEY (`row_id`) REFERENCES `score_rows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_bin;


import type { AuditAction } from "../models/auditModels";

export const ADMIN_ACTIONS: AuditAction[] = [
  "faculty_created", "faculty_updated", "faculty_deleted",
  "university_created", "university_updated", "university_deleted",
  "manager_created", "manager_deleted",
  "assistant_created", "assistant_activated", "assistant_deactivated", "assistant_institution_changed",
  "student_activated", "student_deactivated", "student_faculty_changed", "student_approved",
  "department_created", "department_updated", "department_archived",
  "chair_created", "chair_updated", "chair_archived",
  "sheet_created", "sheet_deleted", "sheet_locked", "sheet_unlocked",
  "form_created", "form_deleted",
  "quiz_created", "quiz_deleted", "quiz_published",
  "api_contract_version_created", "api_contract_version_updated", "api_contract_change_created",
  "api_change_subscription_updated", "data_quality_run_started", "data_quality_exception_updated",
  "data_quality_remediation_created", "data_quality_remediation_approved", "data_quality_remediation_applied", "data_quality_remediation_rolled_back",
  "login", "logout", "password_reset", "two_factor_enabled", "two_factor_disabled",
];

export const FACULTY_ACTIONS: AuditAction[] = [
  "assistant_created", "assistant_activated", "assistant_deactivated", "assistant_institution_changed",
  "student_activated", "student_deactivated", "student_faculty_changed", "student_approved",
  "department_created", "department_updated", "department_archived",
  "chair_created", "chair_updated", "chair_archived",
  "sheet_created", "sheet_deleted", "sheet_locked", "sheet_unlocked",
  "form_created", "form_deleted",
  "quiz_created", "quiz_deleted", "quiz_published",
  "login", "logout", "password_reset", "two_factor_enabled", "two_factor_disabled",
];

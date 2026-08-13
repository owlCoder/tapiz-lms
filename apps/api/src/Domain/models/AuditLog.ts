/**
 * Canonical list of audit action identifiers (single source of truth).
 * The Infrastructure DB schema (`audit.schema.ts`) builds its pgEnum from this
 * tuple so the runtime DB enum and the Domain type can never drift.
 */
export const auditActions = [
  // Auth
  "login",
  "logout",
  "password_reset",
  "two_factor_enabled",
  "two_factor_disabled",
  // Sessions
  "session_created",
  "session_updated",
  "session_deleted",
  // Attendance
  "attendance_added",
  "attendance_removed",
  // Students
  "student_activated",
  "student_deactivated",
  "student_approved",
  "student_faculty_changed",
  // Assistants
  "assistant_activated",
  "assistant_deactivated",
  "assistant_institution_changed",
  "assistant_plan_changed",
  // Licenses
  "license_issued",
  "license_activated",
  "license_revoked",
  "license_deactivated",
  "license_reactivated",
  "license_extended",
  "license_upgraded",
  "license_expired",
  "license_sent",
  "license_deleted",
  // Score sheets
  "sheet_created",
  "sheet_deleted",
  "sheet_locked",
  "sheet_unlocked",
  // Forms
  "form_created",
  "form_deleted",
  // Knowledge / quizzes
  "quiz_created",
  "quiz_deleted",
  "quiz_published",
  // Faculty Manager
  "assistant_created",
  "department_created",
  "department_archived",
  "chair_created",
  "chair_archived",
  // Admin
  "faculty_created",
  "faculty_updated",
  "faculty_deleted",
  "university_created",
  "university_updated",
  "university_deleted",
  "department_updated",
  "chair_updated",
  "manager_created",
  "manager_deleted",
  // Billing / invoices
  "invoice_created",
  "invoice_updated",
  "invoice_issued",
  "invoice_paid",
  "invoice_voided",
  // API lifecycle / data quality
  "api_contract_version_created",
  "api_contract_version_updated",
  "api_contract_change_created",
  "api_change_subscription_updated",
  "data_quality_run_started",
  "data_quality_exception_updated",
  "data_quality_remediation_created",
  "data_quality_remediation_approved",
  "data_quality_remediation_applied",
  "data_quality_remediation_rolled_back",
] as const;

export type AuditAction = (typeof auditActions)[number];

export class AuditLog {
  id!: number;
  actorId!: number;
  actorRole!: string;
  facultyId!: number | null;
  action!: AuditAction;
  entityType!: string | null;
  entityId!: number | null;
  meta!: string | null;
  createdAt!: Date;
}

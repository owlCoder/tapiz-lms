import { pgTable, serial, integer, varchar, text, timestamp, index, pgEnum } from "drizzle-orm/pg-core";

export const auditActionEnum = pgEnum("audit_action", [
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
  "faculty_deleted",
  "university_created",
  "university_deleted",
  "manager_created",
  "manager_deleted",
  // Billing / invoices
  "invoice_created",
  "invoice_updated",
  "invoice_issued",
  "invoice_paid",
  "invoice_voided",
]);

export type AuditAction = (typeof auditActionEnum.enumValues)[number];

export const auditLogs = pgTable("audit_logs", {
  id:         serial("id").primaryKey(),
  actorId:    integer("actor_id").notNull(),
  actorRole:  varchar("actor_role", { length: 30 }).notNull(),
  facultyId:  integer("faculty_id"),
  action:     auditActionEnum("action").notNull(),
  entityType: varchar("entity_type", { length: 60 }),
  entityId:   integer("entity_id"),
  meta:       text("meta"),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_audit_faculty_created").on(t.facultyId, t.createdAt),
  index("idx_audit_actor_created").on(t.actorId, t.createdAt),
  index("idx_audit_created_at").on(t.createdAt),
]);

export type AuditLogRow = typeof auditLogs.$inferSelect;

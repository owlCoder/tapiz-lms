import { sql } from "drizzle-orm";
import { foreignKey, index, int, json, mysqlTable, datetime, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import { dataQualityExceptions } from "./dataQuality.schema";
import { faculties, universities } from "./institution.schema";

export const dataQualityRemediationRuns = mysqlTable("data_quality_remediation_runs", {
  id: int("id").autoincrement().primaryKey(),
  universityId: int("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  scopeUniversity: int("scope_university").generatedAlwaysAs(sql`COALESCE(university_id, 0)`, { mode: "virtual" }),
  scopeFaculty: int("scope_faculty").generatedAlwaysAs(sql`COALESCE(faculty_id, 0)`, { mode: "virtual" }),
  createdBy: int("created_by").notNull(),
  approvedBy: int("approved_by"),
  actionCode: varchar("action_code", { length: 80 }).notNull(),
  ruleVersion: varchar("rule_version", { length: 32 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("draft"),
  itemCount: int("item_count").notNull().default(0),
  successCount: int("success_count").notNull().default(0),
  failureCount: int("failure_count").notNull().default(0),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  requestHash: varchar("request_hash", { length: 64 }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  approvedAt: datetime("approved_at", { mode: "date", fsp: 6 }),
  completedAt: datetime("completed_at", { mode: "date", fsp: 6 }),
  leaseUntil: datetime("lease_until", { mode: "date", fsp: 6 }),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  errorCode: varchar("error_code", { length: 80 }),
}, (t) => [
  uniqueIndex("uq_dq_remediation_scope_idempotency").on(t.scopeUniversity, t.scopeFaculty, t.idempotencyKey),
  index("idx_dq_remediation_runs_scope_created").on(t.universityId, t.facultyId, t.createdAt),
  index("idx_dq_remediation_runs_status").on(t.status),
  index("idx_dq_remediation_runs_status_lease").on(t.status, t.leaseUntil),
]);

export const dataQualityRemediationItems = mysqlTable("data_quality_remediation_items", {
  id: int("id").autoincrement().primaryKey(),
  runId: int("run_id").notNull(),
  exceptionId: int("exception_id").notNull(),
  actionCode: varchar("action_code", { length: 80 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("preview"),
  beforeSnapshot: json("before_snapshot").notNull(),
  afterSnapshot: json("after_snapshot").notNull(),
  preconditionHash: varchar("precondition_hash", { length: 64 }).notNull(),
  appliedAt: datetime("applied_at", { mode: "date", fsp: 6 }),
  rolledBackAt: datetime("rolled_back_at", { mode: "date", fsp: 6 }),
  errorCode: varchar("error_code", { length: 80 }),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  foreignKey({ name: "fk_dqri_run", columns: [t.runId], foreignColumns: [dataQualityRemediationRuns.id] }).onDelete("cascade"),
  foreignKey({ name: "fk_dqri_exception", columns: [t.exceptionId], foreignColumns: [dataQualityExceptions.id] }).onDelete("restrict"),
  uniqueIndex("uq_dq_remediation_items_run_exception").on(t.runId, t.exceptionId),
  index("idx_dq_remediation_items_run_status").on(t.runId, t.status),
  index("idx_dq_remediation_items_exception").on(t.exceptionId),
]);

export type DataQualityRemediationRunRow = typeof dataQualityRemediationRuns.$inferSelect;
export type DataQualityRemediationItemRow = typeof dataQualityRemediationItems.$inferSelect;

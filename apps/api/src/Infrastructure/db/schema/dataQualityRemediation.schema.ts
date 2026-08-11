import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, serial, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { dataQualityExceptions } from "./dataQuality.schema";
import { faculties, universities } from "./institution.schema";

export const dataQualityRemediationRuns = pgTable("data_quality_remediation_runs", {
  id: serial("id").primaryKey(),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  createdBy: integer("created_by").notNull(),
  approvedBy: integer("approved_by"),
  actionCode: varchar("action_code", { length: 80 }).notNull(),
  ruleVersion: varchar("rule_version", { length: 32 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("draft"),
  itemCount: integer("item_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  failureCount: integer("failure_count").notNull().default(0),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  requestHash: varchar("request_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  errorCode: varchar("error_code", { length: 80 }),
}, (t) => [
  uniqueIndex("uq_dq_remediation_scope_idempotency").on(sql`coalesce(${t.universityId}, 0)`, sql`coalesce(${t.facultyId}, 0)`, t.idempotencyKey),
  index("idx_dq_remediation_runs_scope_created").on(t.universityId, t.facultyId, t.createdAt),
  index("idx_dq_remediation_runs_status").on(t.status),
  index("idx_dq_remediation_runs_status_lease").on(t.status, t.leaseUntil),
]);

export const dataQualityRemediationItems = pgTable("data_quality_remediation_items", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => dataQualityRemediationRuns.id, { onDelete: "cascade" }),
  exceptionId: integer("exception_id").notNull().references(() => dataQualityExceptions.id, { onDelete: "restrict" }),
  actionCode: varchar("action_code", { length: 80 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("preview"),
  beforeSnapshot: jsonb("before_snapshot").notNull(),
  afterSnapshot: jsonb("after_snapshot").notNull(),
  preconditionHash: varchar("precondition_hash", { length: 64 }).notNull(),
  appliedAt: timestamp("applied_at", { withTimezone: true }),
  rolledBackAt: timestamp("rolled_back_at", { withTimezone: true }),
  errorCode: varchar("error_code", { length: 80 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_dq_remediation_items_run_exception").on(t.runId, t.exceptionId),
  index("idx_dq_remediation_items_run_status").on(t.runId, t.status),
  index("idx_dq_remediation_items_exception").on(t.exceptionId),
]);

export type DataQualityRemediationRunRow = typeof dataQualityRemediationRuns.$inferSelect;
export type DataQualityRemediationItemRow = typeof dataQualityRemediationItems.$inferSelect;

import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, text, timestamp, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { faculties, universities } from "./institution.schema";

export const dataQualityRuns = pgTable("data_quality_runs", {
  id: serial("id").primaryKey(),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  initiatedBy: integer("initiated_by").notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  summary: jsonb("summary").notNull().default({ total: 0, critical: 0, high: 0, medium: 0, low: 0 }),
  errorCode: varchar("error_code", { length: 80 }),
}, (t) => [
  index("idx_data_quality_runs_scope_started").on(t.universityId, t.facultyId, t.startedAt),
  index("idx_data_quality_runs_status").on(t.status),
  uniqueIndex("uq_data_quality_running_scope")
    .on(sql`coalesce(${t.universityId}, 0)`, sql`coalesce(${t.facultyId}, 0)`)
    .where(sql`${t.status} = 'running'`),
]);

export const dataQualityExceptions = pgTable("data_quality_exceptions", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => dataQualityRuns.id, { onDelete: "restrict" }),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  checkCode: varchar("check_code", { length: 80 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: integer("entity_id"),
  fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
  severity: varchar("severity", { length: 16 }).notNull(),
  details: jsonb("details").notNull().default({}),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  assigneeId: integer("assignee_id"),
  resolutionNote: text("resolution_note"),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolvedBy: integer("resolved_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_data_quality_exceptions_fingerprint").on(t.fingerprint),
  index("idx_data_quality_exceptions_scope_status").on(t.universityId, t.facultyId, t.status),
  index("idx_data_quality_exceptions_run").on(t.runId),
]);

export type DataQualityRunRow = typeof dataQualityRuns.$inferSelect;
export type DataQualityExceptionRow = typeof dataQualityExceptions.$inferSelect;

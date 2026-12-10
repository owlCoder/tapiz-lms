import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, datetime, json, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { faculties, universities } from "./institution.schema";

export const dataQualityRuns = mysqlTable("data_quality_runs", {
  id: int("id").autoincrement().primaryKey(),
  universityId: int("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  initiatedBy: int("initiated_by").notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  scopeUniversity: int("scope_university").generatedAlwaysAs(sql`COALESCE(university_id, 0)`, { mode: "virtual" }),
  scopeFaculty: int("scope_faculty").generatedAlwaysAs(sql`COALESCE(faculty_id, 0)`, { mode: "virtual" }),
  runningGuard: int("running_guard").generatedAlwaysAs(sql`IF(status = 'running', 1, NULL)`, { mode: "virtual" }),
  startedAt: datetime("started_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  finishedAt: datetime("finished_at", { mode: "date", fsp: 6 }),
  summary: json("summary").notNull().default({ total: 0, critical: 0, high: 0, medium: 0, low: 0 }).$defaultFn(() => ({ total: 0, critical: 0, high: 0, medium: 0, low: 0 })),
  errorCode: varchar("error_code", { length: 80 }),
}, (t) => [
  index("idx_data_quality_runs_scope_started").on(t.universityId, t.facultyId, t.startedAt),
  index("idx_data_quality_runs_status").on(t.status),
  uniqueIndex("uq_data_quality_running_scope")
    .on(t.scopeUniversity, t.scopeFaculty, t.runningGuard),
]);

export const dataQualityExceptions = mysqlTable("data_quality_exceptions", {
  id: int("id").autoincrement().primaryKey(),
  runId: int("run_id").notNull().references(() => dataQualityRuns.id, { onDelete: "restrict" }),
  universityId: int("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  checkCode: varchar("check_code", { length: 80 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: int("entity_id"),
  fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
  severity: varchar("severity", { length: 16 }).notNull(),
  details: json("details").notNull().default({}).$defaultFn(() => ({})),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  assigneeId: int("assignee_id"),
  resolutionNote: longtext("resolution_note"),
  firstSeenAt: datetime("first_seen_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lastSeenAt: datetime("last_seen_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  resolvedAt: datetime("resolved_at", { mode: "date", fsp: 6 }),
  resolvedBy: int("resolved_by"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_data_quality_exceptions_fingerprint").on(t.fingerprint),
  index("idx_data_quality_exceptions_scope_status").on(t.universityId, t.facultyId, t.status),
  index("idx_data_quality_exceptions_run").on(t.runId),
]);

export type DataQualityRunRow = typeof dataQualityRuns.$inferSelect;
export type DataQualityExceptionRow = typeof dataQualityExceptions.$inferSelect;

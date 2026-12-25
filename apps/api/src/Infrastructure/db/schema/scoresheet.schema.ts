import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, double, json, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const scoreSheets = mysqlTable("score_sheets", {
  id:           int("id").autoincrement().primaryKey(),
  name:         varchar("name", { length: 200 }).notNull(),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  isActive:     boolean("isActive").notNull().default(true),
  isLocked:     boolean("is_locked").notNull().default(false),
  createdAt:    datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  subject_id:   int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id),
}, (t) => [
  index("idx_score_sheets_subject").on(t.subject_id),
  index("idx_score_sheets_assistant").on(t.assistant_id),
]);

export const scoreColumns = mysqlTable("score_columns", {
  id:        int("id").autoincrement().primaryKey(),
  name:      varchar("name", { length: 100 }).notNull(),
  type:      varchar("type", { length: 20 }).notNull().default("number"),
  formula:   varchar("formula", { length: 500 }),
  position:  int("position").notNull().default(0),
  maxPoints: double("maxPoints"),
  // Absolute points required to pass this column. Optional — when null, consumers fall back to
  // 51% of maxPoints (if maxPoints is defined). Only meaningful for numeric/formula columns.
  passThreshold: double("passThreshold"),
  // Assistant-side collapse only: hides the column from the assistant's own grid/export.
  // Deliberately NOT a student-visibility control — see `studentVisible` below.
  isHidden:  boolean("isHidden").notNull().default(false),
  // Student-facing publication gate. Default true so every pre-existing column keeps the
  // behavior it had when `isHidden` was the only flag (visible unless explicitly hidden).
  studentVisible: boolean("student_visible").notNull().default(true),
  // Optional scheduled release: while set and in the future, students don't see the column even
  // when `studentVisible` is true. Cleared/past means "released". Evaluated on read, not by a
  // cron — the student sheet view is cached 5 min, so release lands within that window.
  releaseAt: datetime("release_at", { mode: "date", fsp: 6 }),
  sheet_id:  int("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_columns_sheet").on(t.sheet_id),
]);

export const scoreRows = mysqlTable("score_rows", {
  id:                  int("id").autoincrement().primaryKey(),
  position:            int("position").notNull().default(0),
  studentId:           int("studentId"),
  studentName:         varchar("studentName", { length: 150 }),
  indexNumber:         varchar("indexNumber", { length: 30 }),
  transferredFromYear: varchar("transferredFromYear", { length: 20 }),
  sheet_id:            int("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_rows_sheet").on(t.sheet_id),
  index("idx_score_rows_student_id").on(t.studentId),
]);

export const scoreCells = mysqlTable("score_cells", {
  id:        int("id").autoincrement().primaryKey(),
  value:     varchar("value", { length: 500 }),
  row_id:    int("row_id").notNull().references(() => scoreRows.id, { onDelete: "cascade" }),
  column_id: int("column_id").notNull().references(() => scoreColumns.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_cells_row").on(t.row_id),
  index("idx_score_cells_column").on(t.column_id),
  uniqueIndex("score_cells_row_id_column_id_key").on(t.row_id, t.column_id),
]);

export const sheetVersions = mysqlTable("sheet_versions", {
  id:              int("id").autoincrement().primaryKey(),
  label:           varchar("label", { length: 200 }).notNull(),
  snapshot:        json("snapshot").notNull(),
  parentVersionId: int("parentVersionId"),
  isFullSnapshot:  boolean("isFullSnapshot").notNull().default(true),
  createdAt:       datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  sheet_id:        int("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
  assistant_id:    int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_sheet_versions_sheet").on(t.sheet_id, t.createdAt),
]);

/**
 * Append-only record of every change to a score cell. Points are kept for years, so this has
 * deliberately no foreign keys: nothing that removes a sheet, row or student takes it along.
 */
export const scoreCellChanges = mysqlTable("score_cell_changes", {
  id:          int("id").autoincrement().primaryKey(),
  sheetId:     int("sheet_id").notNull(),
  rowId:       int("row_id").notNull(),
  columnId:    int("column_id").notNull(),
  columnName:  varchar("column_name", { length: 100 }).notNull(),
  studentId:   int("student_id"),
  indexNumber: varchar("index_number", { length: 30 }),
  oldValue:    varchar("old_value", { length: 500 }),
  newValue:    varchar("new_value", { length: 500 }),
  source:      varchar("source", { length: 20 }).notNull(),
  changedBy:   int("changed_by"),
  changedAt:   datetime("changed_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_score_cell_changes_sheet").on(t.sheetId, t.id),
  index("idx_score_cell_changes_row").on(t.rowId, t.id),
  index("idx_score_cell_changes_student").on(t.studentId),
]);

export type ScoreSheetRow   = typeof scoreSheets.$inferSelect;
export type ScoreColumnRow  = typeof scoreColumns.$inferSelect;
export type ScoreRowRow     = typeof scoreRows.$inferSelect;
export type ScoreCellRow    = typeof scoreCells.$inferSelect;
export type SheetVersionRow = typeof sheetVersions.$inferSelect;

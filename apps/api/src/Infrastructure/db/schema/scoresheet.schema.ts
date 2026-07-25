import {
  pgTable, serial, varchar, integer, boolean, doublePrecision,
  jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const scoreSheets = pgTable("score_sheets", {
  id:           serial("id").primaryKey(),
  name:         varchar("name", { length: 200 }).notNull(),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  isActive:     boolean("isActive").notNull().default(true),
  isLocked:     boolean("is_locked").notNull().default(false),
  createdAt:    timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id),
}, (t) => [
  index("idx_score_sheets_subject").on(t.subject_id),
  index("idx_score_sheets_assistant").on(t.assistant_id),
]);

export const scoreColumns = pgTable("score_columns", {
  id:        serial("id").primaryKey(),
  name:      varchar("name", { length: 100 }).notNull(),
  type:      varchar("type", { length: 20 }).notNull().default("number"),
  formula:   varchar("formula", { length: 500 }),
  position:  integer("position").notNull().default(0),
  maxPoints: doublePrecision("maxPoints"),
  // Absolute points required to pass this column. Optional — when null, consumers fall back to
  // 51% of maxPoints (if maxPoints is defined). Only meaningful for numeric/formula columns.
  passThreshold: doublePrecision("passThreshold"),
  // Assistant-side collapse only: hides the column from the assistant's own grid/export.
  // Deliberately NOT a student-visibility control — see `studentVisible` below.
  isHidden:  boolean("isHidden").notNull().default(false),
  // Student-facing publication gate. Default true so every pre-existing column keeps the
  // behavior it had when `isHidden` was the only flag (visible unless explicitly hidden).
  studentVisible: boolean("student_visible").notNull().default(true),
  // Optional scheduled release: while set and in the future, students don't see the column even
  // when `studentVisible` is true. Cleared/past means "released". Evaluated on read, not by a
  // cron — the student sheet view is cached 5 min, so release lands within that window.
  releaseAt: timestamp("release_at", { withTimezone: true }),
  sheet_id:  integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_columns_sheet").on(t.sheet_id),
]);

export const scoreRows = pgTable("score_rows", {
  id:                  serial("id").primaryKey(),
  position:            integer("position").notNull().default(0),
  studentId:           integer("studentId"),
  studentName:         varchar("studentName", { length: 150 }),
  indexNumber:         varchar("indexNumber", { length: 30 }),
  transferredFromYear: varchar("transferredFromYear", { length: 20 }),
  sheet_id:            integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_rows_sheet").on(t.sheet_id),
  index("idx_score_rows_student_id").on(t.studentId),
]);

export const scoreCells = pgTable("score_cells", {
  id:        serial("id").primaryKey(),
  value:     varchar("value", { length: 500 }),
  row_id:    integer("row_id").notNull().references(() => scoreRows.id, { onDelete: "cascade" }),
  column_id: integer("column_id").notNull().references(() => scoreColumns.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_cells_row").on(t.row_id),
  index("idx_score_cells_column").on(t.column_id),
  uniqueIndex("score_cells_row_id_column_id_key").on(t.row_id, t.column_id),
]);

export const sheetVersions = pgTable("sheet_versions", {
  id:              serial("id").primaryKey(),
  label:           varchar("label", { length: 200 }).notNull(),
  snapshot:        jsonb("snapshot").notNull(),
  parentVersionId: integer("parentVersionId"),
  isFullSnapshot:  boolean("isFullSnapshot").notNull().default(true),
  createdAt:       timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  sheet_id:        integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
  assistant_id:    integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_sheet_versions_sheet").on(t.sheet_id, t.createdAt),
]);

export type ScoreSheetRow   = typeof scoreSheets.$inferSelect;
export type ScoreColumnRow  = typeof scoreColumns.$inferSelect;
export type ScoreRowRow     = typeof scoreRows.$inferSelect;
export type ScoreCellRow    = typeof scoreCells.$inferSelect;
export type SheetVersionRow = typeof sheetVersions.$inferSelect;

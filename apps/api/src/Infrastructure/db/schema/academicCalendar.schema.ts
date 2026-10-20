import { sql } from "drizzle-orm";
import { check, index, int, mysqlTable, longtext, datetime, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

export const academicCalendarPeriods = mysqlTable("academic_calendar_periods", {
  id: int("id").autoincrement().primaryKey(),
  scopeType: varchar("scope_type", { length: 20 }).notNull(),
  scopeId: int("scope_id").notNull(),
  academicYear: varchar("academic_year", { length: 9 }).notNull(),
  kind: varchar("kind", { length: 20 }).notNull(),
  categoryKey: varchar("category_key", { length: 60 }),
  name: varchar("name", { length: 200 }).notNull(),
  startsAt: datetime("starts_at", { mode: "date", fsp: 6 }).notNull(),
  endsAt: datetime("ends_at", { mode: "date", fsp: 6 }).notNull(),
  createdByUserId: int("created_by_user_id").notNull(),
  updatedByUserId: int("updated_by_user_id").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  index("idx_academic_calendar_periods_scope_dates").on(table.scopeType, table.scopeId, table.startsAt, table.endsAt),
  check("academic_calendar_periods_dates_valid", sql`${table.startsAt} < ${table.endsAt}`),
  check("academic_calendar_periods_scope_valid", sql`${table.scopeType} IN ('university', 'faculty')`),
  check("academic_calendar_periods_kind_valid", sql`${table.kind} IN ('semester', 'teaching', 'non_working', 'make_up', 'exam', 'important', 'term', 'enrollment', 'holiday', 'custom')`),
]);

export const academicCalendarCategories = mysqlTable("academic_calendar_categories", {
  id: int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull(),
  key: varchar("key", { length: 60 }).notNull(),
  label: varchar("label", { length: 80 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(),
  sortOrder: int("sort_order").notNull().default(0),
  createdByUserId: int("created_by_user_id").notNull(),
  updatedByUserId: int("updated_by_user_id").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  uniqueIndex("uq_academic_calendar_categories_faculty_key").on(table.facultyId, table.key),
  index("idx_academic_calendar_categories_faculty").on(table.facultyId, table.sortOrder),
  check("academic_calendar_categories_key_valid", sql`${table.key} REGEXP '^[a-z][a-z0-9_-]{1,59}$'`),
  check("academic_calendar_categories_color_valid", sql`${table.color} REGEXP '^#[0-9A-Fa-f]{6}$'`),
]);

export const academicCalendarBlackouts = mysqlTable("academic_calendar_blackouts", {
  id: int("id").autoincrement().primaryKey(),
  scopeType: varchar("scope_type", { length: 20 }).notNull(),
  scopeId: int("scope_id").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  reason: longtext("reason"),
  startsAt: datetime("starts_at", { mode: "date", fsp: 6 }).notNull(),
  endsAt: datetime("ends_at", { mode: "date", fsp: 6 }).notNull(),
  createdByUserId: int("created_by_user_id").notNull(),
  updatedByUserId: int("updated_by_user_id").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  index("idx_academic_calendar_blackouts_scope_dates").on(table.scopeType, table.scopeId, table.startsAt, table.endsAt),
  check("academic_calendar_blackouts_dates_valid", sql`${table.startsAt} < ${table.endsAt}`),
  check("academic_calendar_blackouts_scope_valid", sql`${table.scopeType} IN ('university', 'faculty')`),
]);

export type AcademicCalendarPeriodRow = typeof academicCalendarPeriods.$inferSelect;
export type AcademicCalendarBlackoutRow = typeof academicCalendarBlackouts.$inferSelect;
export type AcademicCalendarCategoryRow = typeof academicCalendarCategories.$inferSelect;

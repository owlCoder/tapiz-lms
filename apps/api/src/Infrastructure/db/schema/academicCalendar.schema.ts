import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const academicCalendarPeriods = pgTable("academic_calendar_periods", {
  id: serial("id").primaryKey(),
  scopeType: varchar("scope_type", { length: 20 }).notNull(),
  scopeId: integer("scope_id").notNull(),
  academicYear: varchar("academic_year", { length: 9 }).notNull(),
  kind: varchar("kind", { length: 20 }).notNull(),
  categoryKey: varchar("category_key", { length: 60 }),
  name: varchar("name", { length: 200 }).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  createdByUserId: integer("created_by_user_id").notNull(),
  updatedByUserId: integer("updated_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_academic_calendar_periods_scope_dates").on(table.scopeType, table.scopeId, table.startsAt, table.endsAt),
  check("academic_calendar_periods_dates_valid", sql`${table.startsAt} < ${table.endsAt}`),
  check("academic_calendar_periods_scope_valid", sql`${table.scopeType} IN ('university', 'faculty')`),
  check("academic_calendar_periods_kind_valid", sql`${table.kind} IN ('semester', 'teaching', 'non_working', 'make_up', 'exam', 'important', 'term', 'enrollment', 'holiday', 'custom')`),
]);

export const academicCalendarCategories = pgTable("academic_calendar_categories", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull(),
  key: varchar("key", { length: 60 }).notNull(),
  label: varchar("label", { length: 80 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdByUserId: integer("created_by_user_id").notNull(),
  updatedByUserId: integer("updated_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_academic_calendar_categories_faculty_key").on(table.facultyId, table.key),
  index("idx_academic_calendar_categories_faculty").on(table.facultyId, table.sortOrder),
  check("academic_calendar_categories_key_valid", sql`${table.key} ~ '^[a-z][a-z0-9_-]{1,59}$'`),
  check("academic_calendar_categories_color_valid", sql`${table.color} ~ '^#[0-9A-Fa-f]{6}$'`),
]);

export const academicCalendarBlackouts = pgTable("academic_calendar_blackouts", {
  id: serial("id").primaryKey(),
  scopeType: varchar("scope_type", { length: 20 }).notNull(),
  scopeId: integer("scope_id").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  reason: text("reason"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  createdByUserId: integer("created_by_user_id").notNull(),
  updatedByUserId: integer("updated_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("idx_academic_calendar_blackouts_scope_dates").on(table.scopeType, table.scopeId, table.startsAt, table.endsAt),
  check("academic_calendar_blackouts_dates_valid", sql`${table.startsAt} < ${table.endsAt}`),
  check("academic_calendar_blackouts_scope_valid", sql`${table.scopeType} IN ('university', 'faculty')`),
]);

export type AcademicCalendarPeriodRow = typeof academicCalendarPeriods.$inferSelect;
export type AcademicCalendarBlackoutRow = typeof academicCalendarBlackouts.$inferSelect;
export type AcademicCalendarCategoryRow = typeof academicCalendarCategories.$inferSelect;

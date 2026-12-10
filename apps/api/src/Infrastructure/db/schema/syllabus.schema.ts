import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, datetime, json, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { subjects } from "./subject.schema";

export const syllabusWeeks = mysqlTable("syllabus_weeks", {
  id:          int("id").autoincrement().primaryKey(),
  subject_id:  int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  weekNumber:  int("week_number").notNull(),
  title:       varchar("title", { length: 200 }).notNull(),
  description: longtext("description").notNull().default(sql`('')`).$defaultFn(() => ""),
  // Ids of `materials` rows linked to this week (soft links — a deleted material
  // id is simply skipped when the week is rendered).
  materialIds: json("material_ids").notNull().default([]).$defaultFn(() => []),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:   datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_syllabus_weeks_subject_week").on(t.subject_id, t.weekNumber),
  index("idx_syllabus_weeks_subject").on(t.subject_id),
]);

export type SyllabusWeekRow = typeof syllabusWeeks.$inferSelect;

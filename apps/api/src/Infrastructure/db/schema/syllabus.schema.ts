import {
  pgTable, serial, varchar, integer, text, timestamp, jsonb, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { subjects } from "./subject.schema";

export const syllabusWeeks = pgTable("syllabus_weeks", {
  id:          serial("id").primaryKey(),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  weekNumber:  integer("week_number").notNull(),
  title:       varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull().default(""),
  // Ids of `materials` rows linked to this week (soft links — a deleted material
  // id is simply skipped when the week is rendered).
  materialIds: jsonb("material_ids").notNull().default([]),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_syllabus_weeks_subject_week").on(t.subject_id, t.weekNumber),
  index("idx_syllabus_weeks_subject").on(t.subject_id),
]);

export type SyllabusWeekRow = typeof syllabusWeeks.$inferSelect;

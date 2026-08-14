import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, serial, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { subjects } from "./subject.schema";

export const releaseCalendarEntries = pgTable("release_calendar_entries", {
  id: serial("id").primaryKey(),
  contentType: varchar("content_type", { length: 20 }).notNull(),
  contentId: integer("content_id").notNull(),
  subjectId: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 300 }).notNull(),
  releaseAt: timestamp("release_at", { withTimezone: true }).notNull(),
  createdByUserId: integer("created_by_user_id").notNull(),
  updatedByUserId: integer("updated_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_release_calendar_content").on(table.contentType, table.contentId),
  index("idx_release_calendar_subject_release_at").on(table.subjectId, table.releaseAt),
  index("idx_release_calendar_release_at").on(table.releaseAt),
  check("release_calendar_content_type_valid", sql`${table.contentType} IN ('material', 'post', 'form', 'quiz', 'practical', 'document', 'deck')`),
]);

export type ReleaseCalendarEntryRow = typeof releaseCalendarEntries.$inferSelect;

import { sql } from "drizzle-orm";
import { check, index, int, mysqlTable, datetime, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import { subjects } from "./subject.schema";

export const releaseCalendarEntries = mysqlTable("release_calendar_entries", {
  id: int("id").autoincrement().primaryKey(),
  contentType: varchar("content_type", { length: 20 }).notNull(),
  contentId: int("content_id").notNull(),
  subjectId: int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 300 }).notNull(),
  releaseAt: datetime("release_at", { mode: "date", fsp: 6 }).notNull(),
  createdByUserId: int("created_by_user_id").notNull(),
  updatedByUserId: int("updated_by_user_id").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  uniqueIndex("uq_release_calendar_content").on(table.contentType, table.contentId),
  index("idx_release_calendar_subject_release_at").on(table.subjectId, table.releaseAt),
  index("idx_release_calendar_release_at").on(table.releaseAt),
  check("release_calendar_content_type_valid", sql`${table.contentType} IN ('material', 'post', 'form', 'quiz', 'practical', 'document', 'deck')`),
]);

export type ReleaseCalendarEntryRow = typeof releaseCalendarEntries.$inferSelect;

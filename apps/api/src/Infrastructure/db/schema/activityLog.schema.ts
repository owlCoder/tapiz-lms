import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, datetime, index, mysqlEnum } from "drizzle-orm/mysql-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

const activityLogEntityValues = ["post", "material", "quiz", "form", "session", "scoresheet", "practical"] as const;
const activityLogActionValues = ["created", "updated", "deleted", "published", "unpublished", "locked", "graded", "submitted"] as const;

export const activityLogs = mysqlTable("activity_logs", {
  id:          int("id").autoincrement().primaryKey(),
  assistantId: int("assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  facultyId:   int("faculty_id"),
  subjectId:   int("subject_id").references(() => subjects.id, { onDelete: "set null" }),
  entity:      mysqlEnum("entity", activityLogEntityValues).notNull(),
  action:      mysqlEnum("action", activityLogActionValues).notNull(),
  entityId:    int("entity_id"),
  entityTitle: varchar("entity_title", { length: 300 }).notNull().default(""),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_activity_logs_assistant").on(t.assistantId, t.createdAt),
]);

export type ActivityLogRow = typeof activityLogs.$inferSelect;

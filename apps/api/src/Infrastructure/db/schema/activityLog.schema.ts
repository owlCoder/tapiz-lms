import {
  pgTable, serial, integer, varchar, timestamp, index, pgEnum,
} from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const activityLogEntityEnum = pgEnum("activity_log_entity", [
  "post", "material", "quiz", "form", "session", "scoresheet", "practical",
]);

export const activityLogActionEnum = pgEnum("activity_log_action", [
  "created", "updated", "deleted", "published", "unpublished", "locked", "graded", "submitted",
]);

export const activityLogs = pgTable("activity_logs", {
  id:          serial("id").primaryKey(),
  assistantId: integer("assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  facultyId:   integer("faculty_id"),
  subjectId:   integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  entity:      activityLogEntityEnum("entity").notNull(),
  action:      activityLogActionEnum("action").notNull(),
  entityId:    integer("entity_id"),
  entityTitle: varchar("entity_title", { length: 300 }).notNull().default(""),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_al_assistant_created").on(t.assistantId, t.createdAt),
  index("idx_al_faculty_created").on(t.facultyId, t.createdAt),
  index("idx_al_subject_created").on(t.subjectId, t.createdAt),
  index("idx_al_created").on(t.createdAt),
]);

export type ActivityLogRow = typeof activityLogs.$inferSelect;

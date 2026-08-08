import {
  pgTable, serial, varchar, integer, text, timestamp, index, primaryKey, boolean, uniqueIndex, check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const notifications = pgTable("notifications", {
  id:               serial("id").primaryKey(),
  subject_id:       integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:     integer("assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  type:             varchar("type", { length: 50 }).notNull().default("ABSENCE_WARNING"),
  category:         varchar("category", { length: 32 }).notNull().default("GENERAL"),
  message:          text("message").notNull(),
  target_student_id: integer("target_student_id").references(() => students.id, { onDelete: "cascade" }),
  target_type:      varchar("target_type", { length: 32 }),
  target_id:        integer("target_id"),
  createdAt:        timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_notif_subject").on(t.subject_id, t.createdAt),
  index("idx_notif_target").on(t.target_type, t.target_id),
  check("notifications_category_check", sql`${t.category} IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS')`),
  check("notifications_target_type_check", sql`${t.target_type} IS NULL OR ${t.target_type} IN ('grade', 'assignment', 'office_hour', 'exam')`),
  check("notifications_target_pair_check", sql`(${t.target_type} IS NULL) = (${t.target_id} IS NULL)`),
]);

export const notificationReads = pgTable("notification_reads", {
  notification_id: integer("notification_id").notNull().references(() => notifications.id, { onDelete: "cascade" }),
  student_id:      integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  readAt:          timestamp("readAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ name: "notification_reads_pkey", columns: [t.notification_id, t.student_id] }),
  index("idx_notif_read_student").on(t.student_id),
]);

/** Sparse opt-out rows. A missing row is enabled, which preserves existing delivery. */
export const notificationPreferences = pgTable("notification_preferences", {
  id:             serial("id").primaryKey(),
  recipient_id:   integer("recipient_id").notNull(),
  recipient_role: varchar("recipient_role", { length: 16 }).notNull(),
  category:       varchar("category", { length: 32 }).notNull(),
  channel:        varchar("channel", { length: 16 }).notNull(),
  enabled:        boolean("enabled").notNull().default(true),
  updatedAt:      timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_notification_preferences_recipient_category_channel")
    .on(t.recipient_id, t.recipient_role, t.category, t.channel),
  index("idx_notification_preferences_student_in_app")
    .on(t.recipient_id, t.recipient_role, t.channel, t.enabled),
  check("notification_preferences_role_check", sql`${t.recipient_role} IN ('student', 'assistant')`),
  check("notification_preferences_category_check", sql`${t.category} IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS')`),
  check("notification_preferences_channel_check", sql`${t.channel} IN ('IN_APP', 'EMAIL')`),
]);

export type NotificationRow     = typeof notifications.$inferSelect;
export type NotificationReadRow = typeof notificationReads.$inferSelect;
export type NotificationPreferenceRow = typeof notificationPreferences.$inferSelect;

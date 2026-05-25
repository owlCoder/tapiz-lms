import {
  pgTable, serial, varchar, integer, text, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants, students } from "@Infrastructure/db/schema/auth.schema";
import { subjects } from "@Infrastructure/db/schema/subject.schema";

export const notifications = pgTable("notifications", {
  id:               serial("id").primaryKey(),
  subject_id:       integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:     integer("assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  type:             varchar("type", { length: 50 }).notNull().default("ABSENCE_WARNING"),
  message:          text("message").notNull(),
  target_student_id: integer("target_student_id").references(() => students.id, { onDelete: "cascade" }),
  createdAt:        timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_notif_subject").on(t.subject_id, t.createdAt),
]);

export const notificationReads = pgTable("notification_reads", {
  notification_id: integer("notification_id").notNull().references(() => notifications.id, { onDelete: "cascade" }),
  student_id:      integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  readAt:          timestamp("readAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_notif_read").on(t.notification_id, t.student_id),
  index("idx_notif_read_student").on(t.student_id),
]);

export type NotificationRow     = typeof notifications.$inferSelect;
export type NotificationReadRow = typeof notificationReads.$inferSelect;

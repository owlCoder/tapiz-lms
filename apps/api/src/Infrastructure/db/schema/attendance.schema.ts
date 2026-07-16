import {
  pgTable, serial, integer, varchar, timestamp, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { students } from "./auth.schema";
import { sessions, subjects } from "./subject.schema";

export const attendances = pgTable("attendances", {
  id:          serial("id").primaryKey(),
  student_id:  integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  session_id:  integer("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  recordedAt:  timestamp("recordedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("attendances_student_session_unique").on(t.student_id, t.session_id),
  index("idx_attendances_session_stats").on(t.session_id, t.student_id, t.recordedAt),
  index("attendances_idx_student_id_recordedat").on(t.student_id, t.recordedAt.desc()),
  index("idx_attendances_recorded_at").on(t.recordedAt.desc()),
]);

/**
 * Per-(student, subject) attendance rollup written by the retention job before raw
 * `attendances` rows of closed academic years are purged (see RETENTION.md). Raw rows
 * are kept for the current + previous academic year; older years live only here.
 */
export const attendanceSummaries = pgTable("attendance_summaries", {
  id:            serial("id").primaryKey(),
  student_id:    integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subject_id:    integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  // Denormalized from subjects.academic_year so retention/history queries never need the join.
  academicYear:  varchar("academic_year", { length: 9 }).notNull(),
  attendedCount: integer("attended_count").notNull(),
  totalSessions: integer("total_sessions").notNull(),
  aggregatedAt:  timestamp("aggregated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("attendance_summaries_student_subject_unique").on(t.student_id, t.subject_id),
  index("idx_attendance_summaries_subject").on(t.subject_id),
  index("idx_attendance_summaries_student_year").on(t.student_id, t.academicYear),
]);

export type AttendanceRow        = typeof attendances.$inferSelect;
export type AttendanceSummaryRow = typeof attendanceSummaries.$inferSelect;

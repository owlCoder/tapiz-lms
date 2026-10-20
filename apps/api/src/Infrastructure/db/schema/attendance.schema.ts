import { sql, desc } from "drizzle-orm";
import { mysqlTable, int, varchar, datetime, uniqueIndex, index } from "drizzle-orm/mysql-core";
import { students } from "./auth.schema";
import { sessions, subjects } from "./subject.schema";

export const attendances = mysqlTable("attendances", {
  id:          int("id").autoincrement().primaryKey(),
  student_id:  int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  session_id:  int("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  recordedAt:  datetime("recordedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("attendances_student_session_unique").on(t.student_id, t.session_id),
  index("idx_attendances_session_stats").on(t.session_id, t.student_id, t.recordedAt),
  index("attendances_idx_student_id_recordedat").on(t.student_id, desc(t.recordedAt)),
  index("idx_attendances_recorded_at").on(desc(t.recordedAt)),
]);

/**
 * Per-(student, subject) attendance rollup written by the retention job before raw
 * `attendances` rows of closed academic years are purged (see RETENTION.md). Raw rows
 * are kept for the current + previous academic year; older years live only here.
 */
export const attendanceSummaries = mysqlTable("attendance_summaries", {
  id:            int("id").autoincrement().primaryKey(),
  student_id:    int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subject_id:    int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  // Denormalized from subjects.academic_year so retention/history queries never need the join.
  academicYear:  varchar("academic_year", { length: 9 }).notNull(),
  attendedCount: int("attended_count").notNull(),
  totalSessions: int("total_sessions").notNull(),
  aggregatedAt:  datetime("aggregated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("attendance_summaries_student_subject_unique").on(t.student_id, t.subject_id),
  index("idx_attendance_summaries_subject").on(t.subject_id),
  index("idx_attendance_summaries_student_year").on(t.student_id, t.academicYear),
]);

export type AttendanceRow        = typeof attendances.$inferSelect;
export type AttendanceSummaryRow = typeof attendanceSummaries.$inferSelect;

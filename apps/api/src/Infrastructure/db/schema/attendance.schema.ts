import {
  pgTable, serial, integer, timestamp, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { students } from "./auth.schema";
import { sessions } from "./subject.schema";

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

export type AttendanceRow = typeof attendances.$inferSelect;

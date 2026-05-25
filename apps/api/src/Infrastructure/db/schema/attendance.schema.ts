import {
  pgTable, serial, integer, timestamp, uniqueIndex,
} from "drizzle-orm/pg-core";
import { students } from "@Infrastructure/db/schema/auth.schema";
import { sessions } from "@Infrastructure/db/schema/subject.schema";

export const attendances = pgTable("attendances", {
  id:          serial("id").primaryKey(),
  student_id:  integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  session_id:  integer("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  recordedAt:  timestamp("recordedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("attendances_student_session_unique").on(t.student_id, t.session_id),
]);

export type AttendanceRow = typeof attendances.$inferSelect;

import { sql } from "drizzle-orm";
import { mysqlTable, int, smallint, varchar, boolean, longtext, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const officeHoursSlots = mysqlTable("office_hours_slots", {
  id:          int("id").autoincrement().primaryKey(),
  assistantId: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subjectId:   int("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  startsAt:    datetime("starts_at", { mode: "date", fsp: 6 }).notNull(),
  endsAt:      datetime("ends_at", { mode: "date", fsp: 6 }).notNull(),
  location:    varchar("location", { length: 200 }).notNull().default(""),
  maxBookings: smallint("max_bookings").notNull().default(1),
  isActive:    boolean("is_active").notNull().default(true),
  notes:       longtext("notes").notNull().default(sql`('')`).$defaultFn(() => ""),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_ohs_assistant").on(t.assistantId),
  index("idx_ohs_subject").on(t.subjectId),
  index("idx_ohs_starts").on(t.startsAt),
]);

export const officeHoursBookings = mysqlTable("office_hours_bookings", {
  id:          int("id").autoincrement().primaryKey(),
  slotId:      int("slot_id").notNull().references(() => officeHoursSlots.id, { onDelete: "cascade" }),
  studentId:   int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  status:      varchar("status", { length: 20 }).notNull().default("confirmed"), // confirmed | cancelled
  note:        longtext("note").notNull().default(sql`('')`).$defaultFn(() => ""),
  bookedAt:    datetime("booked_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  cancelledAt: datetime("cancelled_at", { mode: "date", fsp: 6 }),
}, (t) => [
  uniqueIndex("uq_booking_slot_student").on(t.slotId, t.studentId),
  index("idx_ohb_slot").on(t.slotId),
  index("idx_ohb_student").on(t.studentId),
]);

export type OfficeHoursSlotRow    = typeof officeHoursSlots.$inferSelect;
export type OfficeHoursBookingRow = typeof officeHoursBookings.$inferSelect;

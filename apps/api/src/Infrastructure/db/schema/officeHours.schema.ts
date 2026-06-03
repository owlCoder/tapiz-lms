import {
  pgTable, serial, integer, smallint, varchar, boolean, text, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const officeHoursSlots = pgTable("office_hours_slots", {
  id:          serial("id").primaryKey(),
  assistantId: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subjectId:   integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  startsAt:    timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt:      timestamp("ends_at", { withTimezone: true }).notNull(),
  location:    varchar("location", { length: 200 }).notNull().default(""),
  maxBookings: smallint("max_bookings").notNull().default(1),
  isActive:    boolean("is_active").notNull().default(true),
  notes:       text("notes").notNull().default(""),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_ohs_assistant").on(t.assistantId),
  index("idx_ohs_subject").on(t.subjectId),
  index("idx_ohs_starts").on(t.startsAt),
]);

export const officeHoursBookings = pgTable("office_hours_bookings", {
  id:          serial("id").primaryKey(),
  slotId:      integer("slot_id").notNull().references(() => officeHoursSlots.id, { onDelete: "cascade" }),
  studentId:   integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  status:      varchar("status", { length: 20 }).notNull().default("confirmed"), // confirmed | cancelled
  note:        text("note").notNull().default(""),
  bookedAt:    timestamp("booked_at", { withTimezone: true }).notNull().defaultNow(),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("uq_booking_slot_student").on(t.slotId, t.studentId),
  index("idx_ohb_slot").on(t.slotId),
  index("idx_ohb_student").on(t.studentId),
]);

export type OfficeHoursSlotRow    = typeof officeHoursSlots.$inferSelect;
export type OfficeHoursBookingRow = typeof officeHoursBookings.$inferSelect;

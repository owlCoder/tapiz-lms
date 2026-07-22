import {
  pgTable, serial, varchar, integer, text, timestamp, index, uniqueIndex, doublePrecision,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";
import { scoreColumns, scoreSheets } from "./scoresheet.schema";

export const examTerms = pgTable("exam_terms", {
  id:                   serial("id").primaryKey(),
  subject_id:           integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  name:                 varchar("name", { length: 200 }).notNull(),
  examAt:               timestamp("exam_at", { withTimezone: true }).notNull(),
  location:             varchar("location", { length: 200 }).notNull().default(""),
  // When null the term is open for (un)registration until `examAt`.
  registrationDeadline: timestamp("registration_deadline", { withTimezone: true }),
  maxSeats:             integer("max_seats"),
  notes:                text("notes").notNull().default(""),
  created_by:           integer("created_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:            timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_exam_terms_subject").on(t.subject_id, t.examAt),
]);

export const examRegistrations = pgTable("exam_registrations", {
  id:             serial("id").primaryKey(),
  exam_term_id:   integer("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  student_id:     integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  registeredAt:   timestamp("registered_at", { withTimezone: true }).notNull().defaultNow(),
  assignedSlotAt: timestamp("assigned_slot_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("uq_exam_registrations_term_student").on(t.exam_term_id, t.student_id),
  index("idx_exam_registrations_student").on(t.student_id),
]);

// Optional per-term registration gates: every condition must hold on the student's
// computed scoresheet value (AND-combined, numeric only). No conditions = open term.
export const examEligibilityConditions = pgTable("exam_eligibility_conditions", {
  id:             serial("id").primaryKey(),
  exam_term_id:   integer("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  sheet_id:       integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
  column_id:      integer("column_id").notNull().references(() => scoreColumns.id, { onDelete: "cascade" }),
  operator:       varchar("operator", { length: 2 }).notNull(),
  thresholdValue: doublePrecision("threshold_value").notNull(),
}, (t) => [
  index("idx_exam_eligibility_term").on(t.exam_term_id),
]);

// Flat seat list per term: seatNumber runs 1..maxSeats, one row per registered student.
// Regenerated wholesale on each "generate seating chart" call (delete-then-insert), so it
// always reflects the term's current registration list — no separate room/layout entity.
export const examSeatAssignments = pgTable("exam_seat_assignments", {
  id:           serial("id").primaryKey(),
  exam_term_id: integer("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  student_id:   integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  seatNumber:   integer("seat_number").notNull(),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_exam_seats_term_student").on(t.exam_term_id, t.student_id),
  index("idx_exam_seats_term").on(t.exam_term_id),
]);

export type ExamTermRow                 = typeof examTerms.$inferSelect;
export type ExamRegistrationRow         = typeof examRegistrations.$inferSelect;
export type ExamEligibilityConditionRow = typeof examEligibilityConditions.$inferSelect;
export type ExamSeatAssignmentRow       = typeof examSeatAssignments.$inferSelect;

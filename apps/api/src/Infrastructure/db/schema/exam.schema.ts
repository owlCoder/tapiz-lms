import {
  pgTable, serial, varchar, integer, text, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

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
  id:           serial("id").primaryKey(),
  exam_term_id: integer("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  student_id:   integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  registeredAt: timestamp("registered_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_exam_registrations_term_student").on(t.exam_term_id, t.student_id),
  index("idx_exam_registrations_student").on(t.student_id),
]);

export type ExamTermRow         = typeof examTerms.$inferSelect;
export type ExamRegistrationRow = typeof examRegistrations.$inferSelect;

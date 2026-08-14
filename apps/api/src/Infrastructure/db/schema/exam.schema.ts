import { sql } from "drizzle-orm";
import {
  pgTable, serial, varchar, integer, text, timestamp, index, uniqueIndex, doublePrecision, jsonb, check,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";
import { scoreColumns, scoreSheets } from "./scoresheet.schema";
import type { ExamPaperDifficulty, ExamPaperOptionSnapshot } from "../../../Domain/dto/exam/ExamDto";

export interface StoredExamPaperExportMetadata {
  answerKey: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
  printPackage: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
}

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

export const examPaperPackages = pgTable("exam_paper_packages", {
  id: serial("id").primaryKey(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  exam_term_id: integer("exam_term_id").references(() => examTerms.id, { onDelete: "set null" }),
  title: varchar("title", { length: 200 }).notNull(),
  bank_id: integer("bank_id").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("draft"),
  version: integer("version").notNull().default(1),
  seed: varchar("seed", { length: 128 }).notNull(),
  variant_count: integer("variant_count").notNull(),
  snapshot_hash: varchar("snapshot_hash", { length: 64 }).notNull(),
  export_metadata: jsonb("export_metadata").$type<StoredExamPaperExportMetadata>().notNull(),
  created_by: integer("created_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  finalized_by: integer("finalized_by").references(() => assistants.id, { onDelete: "set null" }),
  finalized_at: timestamp("finalized_at", { withTimezone: true }),
}, (t) => [
  index("idx_exam_paper_packages_subject").on(t.subject_id, t.created_at),
  index("idx_exam_paper_packages_term").on(t.exam_term_id),
  check("ck_exam_paper_packages_status", sql`${t.status} IN ('draft', 'finalized')`),
  check("ck_exam_paper_packages_finalization", sql`(${t.status} = 'draft' AND ${t.finalized_by} IS NULL AND ${t.finalized_at} IS NULL) OR (${t.status} = 'finalized' AND ${t.finalized_at} IS NOT NULL)`),
  check("ck_exam_paper_packages_version_positive", sql`${t.version} > 0`),
  check("ck_exam_paper_packages_variant_count", sql`${t.variant_count} BETWEEN 1 AND 20`),
]);

export const examPaperQuestions = pgTable("exam_paper_questions", {
  id: serial("id").primaryKey(),
  package_id: integer("package_id").notNull().references(() => examPaperPackages.id, { onDelete: "cascade" }),
  source_question_id: integer("source_question_id").notNull(),
  position: integer("position").notNull(),
  text: text("text").notNull(),
  type: varchar("type", { length: 16 }).notNull(),
  points: doublePrecision("points").notNull(),
  explanation: text("explanation"),
  options: jsonb("options").$type<ExamPaperOptionSnapshot[]>().notNull().default([]),
  outcome: varchar("outcome", { length: 200 }),
  topic: varchar("topic", { length: 200 }),
  difficulty: varchar("difficulty", { length: 16 }).$type<ExamPaperDifficulty>().notNull().default("unspecified"),
}, (t) => [
  uniqueIndex("uq_exam_paper_questions_package_position").on(t.package_id, t.position),
  index("idx_exam_paper_questions_package").on(t.package_id),
  check("ck_exam_paper_questions_position", sql`${t.position} >= 0`),
  check("ck_exam_paper_questions_type", sql`${t.type} IN ('single', 'multiple', 'truefalse')`),
  check("ck_exam_paper_questions_points", sql`${t.points} >= 0`),
  check("ck_exam_paper_questions_options", sql`jsonb_typeof(${t.options}) = 'array'`),
  check("ck_exam_paper_questions_difficulty", sql`${t.difficulty} IN ('unspecified', 'easy', 'medium', 'hard')`),
]);

export const examPaperVariants = pgTable("exam_paper_variants", {
  id: serial("id").primaryKey(),
  package_id: integer("package_id").notNull().references(() => examPaperPackages.id, { onDelete: "cascade" }),
  variant_number: integer("variant_number").notNull(),
  seed: varchar("seed", { length: 160 }).notNull(),
  question_ids: jsonb("question_ids").$type<number[]>().notNull().default([]),
  option_orders: jsonb("option_orders").$type<Record<string, number[]>>().notNull().default({}),
}, (t) => [
  uniqueIndex("uq_exam_paper_variants_package_number").on(t.package_id, t.variant_number),
  index("idx_exam_paper_variants_package").on(t.package_id),
  check("ck_exam_paper_variants_number", sql`${t.variant_number} BETWEEN 1 AND 20`),
  check("ck_exam_paper_variants_question_ids", sql`jsonb_typeof(${t.question_ids}) = 'array'`),
  check("ck_exam_paper_variants_option_orders", sql`jsonb_typeof(${t.option_orders}) = 'object'`),
]);

export type ExamTermRow                 = typeof examTerms.$inferSelect;
export type ExamRegistrationRow         = typeof examRegistrations.$inferSelect;
export type ExamEligibilityConditionRow = typeof examEligibilityConditions.$inferSelect;
export type ExamSeatAssignmentRow       = typeof examSeatAssignments.$inferSelect;
export type ExamPaperPackageRow         = typeof examPaperPackages.$inferSelect;
export type ExamPaperQuestionRow        = typeof examPaperQuestions.$inferSelect;
export type ExamPaperVariantRow         = typeof examPaperVariants.$inferSelect;

import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, datetime, index, uniqueIndex, double, json, check } from "drizzle-orm/mysql-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";
import { scoreColumns, scoreSheets } from "./scoresheet.schema";
import type { ExamPaperDifficulty, ExamPaperOptionSnapshot } from "../../../Domain/dto/exam/ExamDto";

export interface StoredExamPaperExportMetadata {
  answerKey: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
  printPackage: { format: "json"; status: "pending" | "ready"; contentHash: string; generatedAt: string | null };
}

export const examTerms = mysqlTable("exam_terms", {
  id:                   int("id").autoincrement().primaryKey(),
  subject_id:           int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  name:                 varchar("name", { length: 200 }).notNull(),
  examAt:               datetime("exam_at", { mode: "date", fsp: 6 }).notNull(),
  location:             varchar("location", { length: 200 }).notNull().default(""),
  // When null the term is open for (un)registration until `examAt`.
  registrationDeadline: datetime("registration_deadline", { mode: "date", fsp: 6 }),
  maxSeats:             int("max_seats"),
  notes:                longtext("notes").notNull().default(sql`('')`).$defaultFn(() => ""),
  created_by:           int("created_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:            datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_exam_terms_subject").on(t.subject_id, t.examAt),
]);

export const examRegistrations = mysqlTable("exam_registrations", {
  id:             int("id").autoincrement().primaryKey(),
  exam_term_id:   int("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  student_id:     int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  registeredAt:   datetime("registered_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  assignedSlotAt: datetime("assigned_slot_at", { mode: "date", fsp: 6 }),
}, (t) => [
  uniqueIndex("uq_exam_registrations_term_student").on(t.exam_term_id, t.student_id),
  index("idx_exam_registrations_student").on(t.student_id),
]);

// Optional per-term registration gates: every condition must hold on the student's
// computed scoresheet value (AND-combined, numeric only). No conditions = open term.
export const examEligibilityConditions = mysqlTable("exam_eligibility_conditions", {
  id:             int("id").autoincrement().primaryKey(),
  exam_term_id:   int("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  sheet_id:       int("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
  column_id:      int("column_id").notNull().references(() => scoreColumns.id, { onDelete: "cascade" }),
  operator:       varchar("operator", { length: 2 }).notNull(),
  thresholdValue: double("threshold_value").notNull(),
}, (t) => [
  index("idx_exam_eligibility_term").on(t.exam_term_id),
]);

// Flat seat list per term: seatNumber runs 1..maxSeats, one row per registered student.
// Regenerated wholesale on each "generate seating chart" call (delete-then-insert), so it
// always reflects the term's current registration list — no separate room/layout entity.
export const examSeatAssignments = mysqlTable("exam_seat_assignments", {
  id:           int("id").autoincrement().primaryKey(),
  exam_term_id: int("exam_term_id").notNull().references(() => examTerms.id, { onDelete: "cascade" }),
  student_id:   int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  seatNumber:   int("seat_number").notNull(),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_exam_seats_term_student").on(t.exam_term_id, t.student_id),
  index("idx_exam_seats_term").on(t.exam_term_id),
]);

export const examPaperPackages = mysqlTable("exam_paper_packages", {
  id: int("id").autoincrement().primaryKey(),
  subject_id: int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  exam_term_id: int("exam_term_id").references(() => examTerms.id, { onDelete: "set null" }),
  title: varchar("title", { length: 200 }).notNull(),
  bank_id: int("bank_id").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("draft"),
  version: int("version").notNull().default(1),
  seed: varchar("seed", { length: 128 }).notNull(),
  variant_count: int("variant_count").notNull(),
  snapshot_hash: varchar("snapshot_hash", { length: 64 }).notNull(),
  export_metadata: json("export_metadata").$type<StoredExamPaperExportMetadata>().notNull(),
  created_by: int("created_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  created_at: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  finalized_by: int("finalized_by").references(() => assistants.id, { onDelete: "set null" }),
  finalized_at: datetime("finalized_at", { mode: "date", fsp: 6 }),
  draftFinalizerGuard: int("draft_finalizer_guard").generatedAlwaysAs(
    sql`CASE WHEN status = 'draft' THEN finalized_by ELSE NULL END`, { mode: "virtual" },
  ),
}, (t) => [
  index("idx_exam_paper_packages_subject").on(t.subject_id, t.created_at),
  index("idx_exam_paper_packages_term").on(t.exam_term_id),
  check("ck_exam_paper_packages_status", sql`${t.status} IN ('draft', 'finalized')`),
  // A virtual guard preserves the draft finalizer invariant while allowing the
  // finalized_by FK to retain SET NULL. No triggers or elevated DB grants are needed.
  check("ck_exam_paper_draft_finalizer", sql`${t.draftFinalizerGuard} IS NULL`),
  check("ck_exam_paper_packages_finalization", sql`(${t.status} = 'draft' AND ${t.finalized_at} IS NULL) OR (${t.status} = 'finalized' AND ${t.finalized_at} IS NOT NULL)`),
  check("ck_exam_paper_packages_version_positive", sql`${t.version} > 0`),
  check("ck_exam_paper_packages_variant_count", sql`${t.variant_count} BETWEEN 1 AND 20`),
]);

export const examPaperQuestions = mysqlTable("exam_paper_questions", {
  id: int("id").autoincrement().primaryKey(),
  package_id: int("package_id").notNull().references(() => examPaperPackages.id, { onDelete: "cascade" }),
  source_question_id: int("source_question_id").notNull(),
  position: int("position").notNull(),
  text: longtext("text").notNull(),
  type: varchar("type", { length: 16 }).notNull(),
  points: double("points").notNull(),
  explanation: longtext("explanation"),
  options: json("options").$type<ExamPaperOptionSnapshot[]>().notNull().default([]).$defaultFn(() => []),
  outcome: varchar("outcome", { length: 200 }),
  topic: varchar("topic", { length: 200 }),
  difficulty: varchar("difficulty", { length: 16 }).$type<ExamPaperDifficulty>().notNull().default("unspecified"),
}, (t) => [
  uniqueIndex("uq_exam_paper_questions_package_position").on(t.package_id, t.position),
  index("idx_exam_paper_questions_package").on(t.package_id),
  check("ck_exam_paper_questions_position", sql`${t.position} >= 0`),
  check("ck_exam_paper_questions_type", sql`${t.type} IN ('single', 'multiple', 'truefalse')`),
  check("ck_exam_paper_questions_points", sql`${t.points} >= 0`),
  check("ck_exam_paper_questions_options", sql`JSON_TYPE(${t.options}) = 'ARRAY'`),
  check("ck_exam_paper_questions_difficulty", sql`${t.difficulty} IN ('unspecified', 'easy', 'medium', 'hard')`),
]);

export const examPaperVariants = mysqlTable("exam_paper_variants", {
  id: int("id").autoincrement().primaryKey(),
  package_id: int("package_id").notNull().references(() => examPaperPackages.id, { onDelete: "cascade" }),
  variant_number: int("variant_number").notNull(),
  seed: varchar("seed", { length: 160 }).notNull(),
  question_ids: json("question_ids").$type<number[]>().notNull().default([]).$defaultFn(() => []),
  option_orders: json("option_orders").$type<Record<string, number[]>>().notNull().default({}).$defaultFn(() => ({})),
}, (t) => [
  uniqueIndex("uq_exam_paper_variants_package_number").on(t.package_id, t.variant_number),
  index("idx_exam_paper_variants_package").on(t.package_id),
  check("ck_exam_paper_variants_number", sql`${t.variant_number} BETWEEN 1 AND 20`),
  check("ck_exam_paper_variants_question_ids", sql`JSON_TYPE(${t.question_ids}) = 'ARRAY'`),
  check("ck_exam_paper_variants_option_orders", sql`JSON_TYPE(${t.option_orders}) = 'OBJECT'`),
]);

export type ExamTermRow                 = typeof examTerms.$inferSelect;
export type ExamRegistrationRow         = typeof examRegistrations.$inferSelect;
export type ExamEligibilityConditionRow = typeof examEligibilityConditions.$inferSelect;
export type ExamSeatAssignmentRow       = typeof examSeatAssignments.$inferSelect;
export type ExamPaperPackageRow         = typeof examPaperPackages.$inferSelect;
export type ExamPaperQuestionRow        = typeof examPaperQuestions.$inferSelect;
export type ExamPaperVariantRow         = typeof examPaperVariants.$inferSelect;

import {
  pgTable, serial, varchar, integer, boolean, text, doublePrecision,
  smallint, jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";
import { projectTeams } from "./team.schema";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";

export const questionBanks = pgTable("question_banks", {
  id:           serial("id").primaryKey(),
  name:         varchar("name", { length: 200 }).notNull(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_question_banks_subject").on(t.subject_id),
  index("idx_question_banks_assistant").on(t.assistant_id),
]);

export const questionBankSubjects = pgTable("question_bank_subjects", {
  id:                     serial("id").primaryKey(),
  bank_id:                integer("bank_id").notNull().references(() => questionBanks.id, { onDelete: "cascade" }),
  subject_id:             integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  linked_by_assistant_id: integer("linked_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  linkedAt:               timestamp("linkedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_question_bank_subjects_bank_subject").on(t.bank_id, t.subject_id),
  index("idx_question_bank_subjects_subject").on(t.subject_id),
]);

export const questions = pgTable("questions", {
  id:          serial("id").primaryKey(),
  bank_id:     integer("bank_id").notNull().references(() => questionBanks.id, { onDelete: "cascade" }),
  text:        text("text").notNull(),
  type:        varchar("type", { length: 20 }).notNull().default("single"),
  points:      doublePrecision("points").notNull().default(1),
  explanation: text("explanation"),
  position:    integer("position").notNull().default(0),
  createdAt:   timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_questions_bank").on(t.bank_id),
]);

export const questionOptions = pgTable("question_options", {
  id:          serial("id").primaryKey(),
  question_id: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  text:        varchar("text", { length: 500 }).notNull(),
  is_correct:  boolean("is_correct").notNull().default(false),
  position:    integer("position").notNull().default(0),
}, (t) => [
  index("idx_question_options_question").on(t.question_id),
]);

export const quizzes = pgTable("quizzes", {
  id:               serial("id").primaryKey(),
  title:            varchar("title", { length: 300 }).notNull(),
  subject_id:       integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:     integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  opensAt:          timestamp("opensAt", { withTimezone: true }),
  closesAt:         timestamp("closesAt", { withTimezone: true }),
  durationMinutes:  integer("durationMinutes"),
  maxAttempts:      smallint("maxAttempts").notNull().default(1),
  shuffleQuestions: boolean("shuffleQuestions").notNull().default(false),
  shuffleOptions:   boolean("shuffleOptions").notNull().default(false),
  showResultsAfter: varchar("showResultsAfter", { length: 20 }).notNull().default("submission"),
  showDetailedResults: boolean("showDetailedResults").notNull().default(true),
  scoreColumnId:    integer("scoreColumnId"),
  penaltyPercent:   doublePrecision("penaltyPercent"),
  drawCount:        integer("drawCount"),
  drawMode:         varchar("drawMode", { length: 20 }).notNull().default("fixed"),
  drawBankId:       integer("drawBankId").references(() => questionBanks.id, { onDelete: "set null" }),
  drawTagIds:       jsonb("drawTagIds").$type<number[] | null>(),
  // Practice quizzes are self-study: unlimited retries and no grade sync. Enforced in
  // QuizAttemptStartService (skips the maxAttempts guard) and QuizCrudService (forces
  // scoreColumnId to null, which is what the submit-buffer already reads to skip grading).
  isPractice:       boolean("isPractice").notNull().default(false),
  /**
   * Lockdown mode (#41): the attempt runs fullscreen and leaving it is recorded.
   *
   * Off by default so no existing quiz changes behaviour on deploy. It never blocks or auto-submits
   * — see `quiz_attempts.focusLossCount` for why the signal is advisory.
   */
  lockdownMode:     boolean("lockdownMode").notNull().default(false),
  createdAt:        timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:        timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_quizzes_opens_closes").on(t.subject_id, t.opensAt, t.closesAt),
]);

export const quizQuestions = pgTable("quiz_questions", {
  id:          serial("id").primaryKey(),
  quiz_id:     integer("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  question_id: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  position:    integer("position").notNull().default(0),
}, (t) => [
  index("idx_quiz_questions_quiz").on(t.quiz_id),
  uniqueIndex("idx_quiz_questions_unique").on(t.quiz_id, t.question_id),
]);

export const quizAttempts = pgTable("quiz_attempts", {
  id:            serial("id").primaryKey(),
  quiz_id:       integer("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  student_id:    integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  questionOrder: jsonb("questionOrder").notNull().default([]),
  optionOrders:  jsonb("optionOrders").notNull().default({}),
  startedAt:     timestamp("startedAt", { withTimezone: true }).notNull().defaultNow(),
  submittedAt:   timestamp("submittedAt", { withTimezone: true }),
  score:         doublePrecision("score"),
  maxScore:      doublePrecision("maxScore"),
  draftAnswers:  jsonb("draftAnswers").default({}),
  /**
   * How many times the student left the attempt while lockdown mode was on (#41).
   *
   * A COUNTER RATHER THAN A VERDICT: leaving the tab is not proof of cheating. An incoming call, an
   * OS notification and a screen-reader switch all fire the same browser events, so this is an
   * advisory signal an assistant interprets, never something the system acts on by itself — the
   * attempt is never auto-submitted and access is never revoked. That is the difference between
   * proctoring and surveillance, and it is why nothing in the codebase branches on this value.
   */
  focusLossCount: integer("focusLossCount").notNull().default(0),
  /**
   * The most recent focus-loss events (`{ at, kind, awayMs }`), newest last, capped in the service.
   *
   * The count alone cannot distinguish a notification banner from ten minutes in another window, so
   * the durations are what make the number readable. Capped and stored inline as JSONB rather than
   * as rows in their own table: writing one row per event would put an INSERT on the exam hot path
   * and a JOIN on every result view, and the serverless connection budget (Aiven free tier, pool
   * max 1 per warm instance) is the binding constraint during an exam when the whole class is
   * active at once.
   */
  focusEvents:   jsonb("focusEvents").$type<AttemptFocusEvent[]>().notNull().default([]),
}, (t) => [
  index("idx_quiz_attempts_student").on(t.student_id),
  uniqueIndex("uq_quiz_attempt_active").on(t.quiz_id, t.student_id).where(sql`${t.submittedAt} IS NULL`),
  // Retention job scans submitted attempts older than the payload-strip cutoff (see RETENTION.md).
  index("idx_quiz_attempts_submitted_at").on(t.submittedAt),
]);

export const attemptAnswers = pgTable("attempt_answers", {
  id:              serial("id").primaryKey(),
  attempt_id:      integer("attempt_id").notNull().references(() => quizAttempts.id, { onDelete: "cascade" }),
  question_id:     integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedOptions: jsonb("selectedOptions").notNull().default([]),
}, (t) => [
  index("idx_attempt_answers_attempt").on(t.attempt_id),
  uniqueIndex("idx_attempt_answers_unique").on(t.attempt_id, t.question_id),
]);

export const practicalActivities = pgTable("practical_activities", {
  id:               serial("id").primaryKey(),
  subject_id:       integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:     integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  title:            varchar("title", { length: 300 }).notNull(),
  activityType:     varchar("activityType", { length: 100 }).notNull().default("kolokvijum"),
  description:      text("description").notNull().default(""),
  visibleFrom:      timestamp("visibleFrom", { withTimezone: true }),
  uploadsOpenAt:    timestamp("uploadsOpenAt", { withTimezone: true }),
  uploadsCloseAt:   timestamp("uploadsCloseAt", { withTimezone: true }),
  allowedMimeTypes: jsonb("allowedMimeTypes").notNull().default([]),
  maxFileSizeMb:    smallint("maxFileSizeMb").notNull().default(10),
  scoreColumnId:    integer("scoreColumnId"),
  createdAt:        timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:        timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_practical_activities_subject").on(t.subject_id),
]);

export const activityAttachments = pgTable("activity_attachments", {
  id:          serial("id").primaryKey(),
  activity_id: integer("activity_id").notNull().references(() => practicalActivities.id, { onDelete: "cascade" }),
  fileId:      varchar("fileId", { length: 512 }).notNull(),
  fileName:    varchar("fileName", { length: 300 }).notNull(),
  mimeType:    varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:        integer("size").notNull().default(0),
  uploadedAt:  timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_activity_attachments_activity").on(t.activity_id),
]);

export const activitySubmissions = pgTable("activity_submissions", {
  id:          serial("id").primaryKey(),
  activity_id: integer("activity_id").notNull().references(() => practicalActivities.id, { onDelete: "cascade" }),
  student_id:  integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  score:       doublePrecision("score"),
  comment:     text("comment"),
  submittedAt: timestamp("submittedAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_activity_submissions_activity").on(t.activity_id),
  uniqueIndex("idx_activity_submissions_unique").on(t.activity_id, t.student_id),
]);

export const submissionFiles = pgTable("submission_files", {
  id:            serial("id").primaryKey(),
  submission_id: integer("submission_id").notNull().references(() => activitySubmissions.id, { onDelete: "cascade" }),
  fileId:        varchar("fileId", { length: 512 }).notNull(),
  fileName:      varchar("fileName", { length: 300 }).notNull(),
  mimeType:      varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:          integer("size").notNull().default(0),
  uploadedAt:    timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
  /** SHA-256 hex of the raw file bytes, computed at upload time. Used only to group
   * bit-for-bit identical submissions within the same activity (AntiCheat exact-match check) —
   * not a security/integrity hash, so no salt/HMAC needed. Nullable: files uploaded before this
   * column existed have no hash and are simply excluded from duplicate grouping. */
  contentHash:   varchar("contentHash", { length: 64 }),
}, (t) => [
  index("idx_submission_files_submission").on(t.submission_id),
  index("idx_submission_files_hash").on(t.contentHash),
]);

export const questionTags = pgTable("question_tags", {
  id:      serial("id").primaryKey(),
  bank_id: integer("bank_id").notNull().references(() => questionBanks.id, { onDelete: "cascade" }),
  name:    varchar("name", { length: 50 }).notNull(),
  color:   varchar("color", { length: 7 }).notNull().default("#6366f1"),
}, (t) => [
  index("idx_question_tags_bank").on(t.bank_id),
  uniqueIndex("idx_question_tags_bank_name").on(t.bank_id, t.name),
]);

export const questionTagAssignments = pgTable("question_tag_assignments", {
  question_id: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  tag_id:      integer("tag_id").notNull().references(() => questionTags.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_question_tag_assignments_question").on(t.question_id),
  index("idx_question_tag_assignments_tag").on(t.tag_id),
]);

/**
 * Per-team availability window override for a quiz (proposal #52).
 *
 * WHY `project_teams` AND NOT `student_groups`: `student_groups` (timetable.schema.ts) is one of
 * the 13 timetable tables deliberately NOT applied to production while that feature is disabled
 * (see apps/api/CLAUDE.md). Building on it would ship a feature that is dead on prod.
 * `project_teams` / `project_team_members` are live, subject-scoped, and already the group concept
 * assistants use for lab groups.
 *
 * PRECEDENCE (see QuizAvailabilityService for the full rationale):
 * an explicit team override fully REPLACES the quiz's global `opensAt`/`closesAt` for that team's
 * members; a student with no override keeps the global window. Both bounds are stored together and
 * applied as a pair — never mixed field-by-field with the global window, so an assistant reading a
 * team's window in the UI sees exactly what that team gets.
 *
 * The multi-team case is structurally impossible today: `uq_project_team_members_subject_student`
 * (team.schema.ts) allows a student at most one team per subject, and a quiz belongs to exactly one
 * subject. The resolver still orders deterministically (lowest team id) so that if that uniqueness
 * constraint is ever relaxed, behaviour stays defined rather than depending on row order.
 */
export const quizTeamWindows = pgTable("quiz_team_windows", {
  id:       serial("id").primaryKey(),
  quiz_id:  integer("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  team_id:  integer("team_id").notNull().references(() => projectTeams.id, { onDelete: "cascade" }),
  opensAt:  timestamp("opensAt", { withTimezone: true }),
  closesAt: timestamp("closesAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // One window per (quiz, team) — an upsert target, so "set the window" is idempotent.
  uniqueIndex("uq_quiz_team_windows_quiz_team").on(t.quiz_id, t.team_id),
  // Covers the hot resolver path: given a quiz + the student's team ids, fetch the window.
  index("idx_quiz_team_windows_quiz").on(t.quiz_id),
  index("idx_quiz_team_windows_team").on(t.team_id),
]);

export type QuizTeamWindowRow     = typeof quizTeamWindows.$inferSelect;
export type QuestionBankRow       = typeof questionBanks.$inferSelect;
export type QuestionBankSubjectRow = typeof questionBankSubjects.$inferSelect;
export type QuestionRow           = typeof questions.$inferSelect;
export type QuestionOptionRow     = typeof questionOptions.$inferSelect;
export type QuizRow               = typeof quizzes.$inferSelect;
export type QuizQuestionRow       = typeof quizQuestions.$inferSelect;
export type QuizAttemptRow        = typeof quizAttempts.$inferSelect;
export type AttemptAnswerRow      = typeof attemptAnswers.$inferSelect;
export type PracticalActivityRow  = typeof practicalActivities.$inferSelect;
export type ActivityAttachmentRow = typeof activityAttachments.$inferSelect;
export type ActivitySubmissionRow = typeof activitySubmissions.$inferSelect;
export type SubmissionFileRow     = typeof submissionFiles.$inferSelect;
export type QuestionTagRow        = typeof questionTags.$inferSelect;
export type QuestionTagAssignmentRow = typeof questionTagAssignments.$inferSelect;

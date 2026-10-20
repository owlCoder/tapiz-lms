import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, datetime, index } from "drizzle-orm/mysql-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const flashcardSets = mysqlTable("flashcard_sets", {
  id:         int("id").autoincrement().primaryKey(),
  name:       varchar("name", { length: 200 }).notNull(),
  subject_id: int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  student_id: int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  createdAt:  datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:  datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_flashcard_sets_subject").on(t.subject_id),
  index("idx_flashcard_sets_student").on(t.student_id),
]);

export const flashcards = mysqlTable("flashcards", {
  id:        int("id").autoincrement().primaryKey(),
  set_id:    int("set_id").notNull().references(() => flashcardSets.id, { onDelete: "cascade" }),
  question:  longtext("question").notNull(),
  answer:    longtext("answer").notNull(),
  position:  int("position").notNull().default(0),
  createdAt: datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_flashcards_set").on(t.set_id),
]);

export const flashcardSetPublicTokens = mysqlTable("flashcard_set_public_tokens", {
  id:         int("id").autoincrement().primaryKey(),
  token:      varchar("token", { length: 36 }).notNull().unique().$defaultFn(() => crypto.randomUUID()),
  set_id:     int("set_id").notNull().references(() => flashcardSets.id, { onDelete: "cascade" }),
  expires_at: datetime("expires_at", { mode: "date", fsp: 6 }),
  created_at: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_flashcard_set_tokens_set").on(t.set_id),
]);

/*
 * Assistant-curated flashcards pushed to a subject's students (proposal #54).
 *
 * Deliberately a SEPARATE table from `flashcardSets` rather than making that table's
 * `student_id` nullable and adding an `assistant_id` alongside it. Question banks expose
 * correct answers (see `QuestionBankService.assertOwnsBank`), so the rule that matters is
 * "students read only what an assistant deliberately published, and can never mutate it".
 * With one shared table that rule lives in an owner-kind branch inside every one of the 11
 * existing student-only flashcard routes. With two tables it is structural: students address
 * only `flashcardSets`, assistants address only `publishedFlashcardSets`, and no row is
 * reachable by both roles. Nothing here is nullable-owner, so there is no bad state to guard.
 */
export const publishedFlashcardSets = mysqlTable("published_flashcard_sets", {
  id:           int("id").autoincrement().primaryKey(),
  name:         varchar("name", { length: 200 }).notNull(),
  subject_id:   int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  /** NULL = draft. Students see a set only once its owning assistant sets this. */
  published_at: datetime("published_at", { mode: "date", fsp: 6 }),
  createdAt:    datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_published_flashcard_sets_subject").on(t.subject_id),
  index("idx_published_flashcard_sets_assistant").on(t.assistant_id),
]);

/*
 * Card longtext is SNAPSHOTTED at publish time, not referenced back to `questions`. A live
 * reference would let a later bank edit silently rewrite what students are already studying,
 * and would make deleting a bank decide (via ON DELETE) whether students keep their material.
 */
export const publishedFlashcards = mysqlTable("published_flashcards", {
  id:        int("id").autoincrement().primaryKey(),
  set_id:    int("set_id").notNull().references(() => publishedFlashcardSets.id, { onDelete: "cascade" }),
  question:  longtext("question").notNull(),
  answer:    longtext("answer").notNull(),
  position:  int("position").notNull().default(0),
  createdAt: datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_published_flashcards_set").on(t.set_id),
]);

export type FlashcardSetRow            = typeof flashcardSets.$inferSelect;
export type PublishedFlashcardSetRow   = typeof publishedFlashcardSets.$inferSelect;
export type PublishedFlashcardRow      = typeof publishedFlashcards.$inferSelect;
export type FlashcardRow               = typeof flashcards.$inferSelect;
export type FlashcardSetPublicTokenRow = typeof flashcardSetPublicTokens.$inferSelect;

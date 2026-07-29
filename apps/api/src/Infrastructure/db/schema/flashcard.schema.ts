import {
  pgTable, serial, varchar, integer, text, timestamp, index, uuid,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const flashcardSets = pgTable("flashcard_sets", {
  id:         serial("id").primaryKey(),
  name:       varchar("name", { length: 200 }).notNull(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  student_id: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  createdAt:  timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:  timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_flashcard_sets_subject").on(t.subject_id),
  index("idx_flashcard_sets_student").on(t.student_id),
]);

export const flashcards = pgTable("flashcards", {
  id:        serial("id").primaryKey(),
  set_id:    integer("set_id").notNull().references(() => flashcardSets.id, { onDelete: "cascade" }),
  question:  text("question").notNull(),
  answer:    text("answer").notNull(),
  position:  integer("position").notNull().default(0),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_flashcards_set").on(t.set_id),
]);

export const flashcardSetPublicTokens = pgTable("flashcard_set_public_tokens", {
  id:         serial("id").primaryKey(),
  token:      uuid("token").notNull().unique().defaultRandom(),
  set_id:     integer("set_id").notNull().references(() => flashcardSets.id, { onDelete: "cascade" }),
  expires_at: timestamp("expires_at", { withTimezone: true }),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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
export const publishedFlashcardSets = pgTable("published_flashcard_sets", {
  id:           serial("id").primaryKey(),
  name:         varchar("name", { length: 200 }).notNull(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  /** NULL = draft. Students see a set only once its owning assistant sets this. */
  published_at: timestamp("published_at", { withTimezone: true }),
  createdAt:    timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_published_flashcard_sets_subject").on(t.subject_id),
  index("idx_published_flashcard_sets_assistant").on(t.assistant_id),
]);

/*
 * Card text is SNAPSHOTTED at publish time, not referenced back to `questions`. A live
 * reference would let a later bank edit silently rewrite what students are already studying,
 * and would make deleting a bank decide (via ON DELETE) whether students keep their material.
 */
export const publishedFlashcards = pgTable("published_flashcards", {
  id:        serial("id").primaryKey(),
  set_id:    integer("set_id").notNull().references(() => publishedFlashcardSets.id, { onDelete: "cascade" }),
  question:  text("question").notNull(),
  answer:    text("answer").notNull(),
  position:  integer("position").notNull().default(0),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_published_flashcards_set").on(t.set_id),
]);

export type FlashcardSetRow            = typeof flashcardSets.$inferSelect;
export type PublishedFlashcardSetRow   = typeof publishedFlashcardSets.$inferSelect;
export type PublishedFlashcardRow      = typeof publishedFlashcards.$inferSelect;
export type FlashcardRow               = typeof flashcards.$inferSelect;
export type FlashcardSetPublicTokenRow = typeof flashcardSetPublicTokens.$inferSelect;

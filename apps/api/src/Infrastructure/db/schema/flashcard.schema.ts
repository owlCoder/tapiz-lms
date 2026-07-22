import {
  pgTable, serial, varchar, integer, text, timestamp, index, uuid,
} from "drizzle-orm/pg-core";
import { students } from "./auth.schema";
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

export type FlashcardSetRow            = typeof flashcardSets.$inferSelect;
export type FlashcardRow               = typeof flashcards.$inferSelect;
export type FlashcardSetPublicTokenRow = typeof flashcardSetPublicTokens.$inferSelect;

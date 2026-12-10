import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, longtext, json, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { subjects } from "./subject.schema";
import { assistants, students } from "./auth.schema";
import type { QuestionCondition } from "../../../Domain/dto/forms/FormQuestionDto";

export const forms = mysqlTable("forms", {
  id:           int("id").autoincrement().primaryKey(),
  title:        varchar("title", { length: 200 }).notNull(),
  description:  longtext("description"),
  publicToken:  varchar("publicToken", { length: 64 }).notNull().unique(),
  isActive:          boolean("isActive").notNull().default(true),
  isResultsPublic:   boolean("isResultsPublic").notNull().default(false),
  openAt:       datetime("openAt", { mode: "date", fsp: 6 }),
  closeAt:      datetime("closeAt", { mode: "date", fsp: 6 }),
  assistantId:  int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subject_id:   int("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  createdAt:    datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_forms_assistant").on(t.assistantId),
  index("idx_forms_subject").on(t.subject_id),
  index("idx_forms_created_at").on(t.createdAt),
]);

export const formShares = mysqlTable("form_shares", {
  id:           int("id").autoincrement().primaryKey(),
  form_id:      int("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    int("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("form_shares_form_assistant_unique").on(t.form_id, t.assistant_id),
  index("idx_form_shares_assistant").on(t.assistant_id),
]);

export const formQuestions = mysqlTable("form_questions", {
  id:        int("id").autoincrement().primaryKey(),
  formId:    int("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  label:     varchar("label", { length: 300 }).notNull(),
  type:      varchar("type", { length: 20 }).notNull().default("text"),
  required:  boolean("required").notNull().default(false),
  options:   json("options").$type<string[]>().default([]).$defaultFn(() => []),
  position:  int("position").notNull().default(0),
  condition: json("condition").$type<QuestionCondition | null>(),
  createdAt: datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_form_questions_form").on(t.formId),
]);

export const formResponses = mysqlTable("form_responses", {
  id:          int("id").autoincrement().primaryKey(),
  formId:      int("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  // Set when an authenticated student submits (Google-Forms style); null for anonymous public-token submits.
  studentId:   int("student_id").references(() => students.id, { onDelete: "set null" }),
  answers:     json("answers").notNull().default({}).$defaultFn(() => ({})),
  submittedAt: datetime("submittedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  ip:          varchar("ip", { length: 45 }),
}, (t) => [
  index("idx_form_responses_form").on(t.formId),
  index("idx_form_responses_form_submitted").on(t.formId, t.submittedAt),
  // One authenticated response per (form, student); anonymous rows (student_id IS NULL) are unconstrained.
  uniqueIndex("form_responses_form_student_uniq")
    .on(t.formId, t.studentId),
]);

export type FormRow         = typeof forms.$inferSelect;
export type FormQuestionRow = typeof formQuestions.$inferSelect;
export type FormResponseRow = typeof formResponses.$inferSelect;
export type FormShareRow    = typeof formShares.$inferSelect;

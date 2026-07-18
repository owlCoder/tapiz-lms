import { sql } from "drizzle-orm";
import {
  pgTable, serial, varchar, integer, boolean, text, jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { subjects } from "./subject.schema";
import { assistants, students } from "./auth.schema";
import type { QuestionCondition } from "../../../Domain/dto/forms/FormQuestionDto";

export const forms = pgTable("forms", {
  id:           serial("id").primaryKey(),
  title:        varchar("title", { length: 200 }).notNull(),
  description:  text("description"),
  publicToken:  varchar("publicToken", { length: 64 }).notNull().unique(),
  isActive:          boolean("isActive").notNull().default(true),
  isResultsPublic:   boolean("isResultsPublic").notNull().default(false),
  openAt:       timestamp("openAt", { withTimezone: true }),
  closeAt:      timestamp("closeAt", { withTimezone: true }),
  assistantId:  integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subject_id:   integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  createdAt:    timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_forms_assistant").on(t.assistantId),
  index("idx_forms_subject").on(t.subject_id),
  index("idx_forms_created_at").on(t.createdAt),
]);

export const formShares = pgTable("form_shares", {
  id:           serial("id").primaryKey(),
  form_id:      integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    integer("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("form_shares_form_assistant_unique").on(t.form_id, t.assistant_id),
  index("idx_form_shares_assistant").on(t.assistant_id),
]);

export const formQuestions = pgTable("form_questions", {
  id:        serial("id").primaryKey(),
  formId:    integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  label:     varchar("label", { length: 300 }).notNull(),
  type:      varchar("type", { length: 20 }).notNull().default("text"),
  required:  boolean("required").notNull().default(false),
  options:   jsonb("options").$type<string[]>().default([]),
  position:  integer("position").notNull().default(0),
  condition: jsonb("condition").$type<QuestionCondition | null>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_form_questions_form").on(t.formId),
]);

export const formResponses = pgTable("form_responses", {
  id:          serial("id").primaryKey(),
  formId:      integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  // Set when an authenticated student submits (Google-Forms style); null for anonymous public-token submits.
  studentId:   integer("student_id").references(() => students.id, { onDelete: "set null" }),
  answers:     jsonb("answers").notNull().default({}),
  submittedAt: timestamp("submittedAt", { withTimezone: true }).notNull().defaultNow(),
  ip:          varchar("ip", { length: 45 }),
}, (t) => [
  index("idx_form_responses_form").on(t.formId),
  index("idx_form_responses_form_submitted").on(t.formId, t.submittedAt),
  // One authenticated response per (form, student); anonymous rows (student_id IS NULL) are unconstrained.
  uniqueIndex("form_responses_form_student_uniq")
    .on(t.formId, t.studentId)
    .where(sql`${t.studentId} IS NOT NULL`),
]);

export type FormRow         = typeof forms.$inferSelect;
export type FormQuestionRow = typeof formQuestions.$inferSelect;
export type FormResponseRow = typeof formResponses.$inferSelect;
export type FormShareRow    = typeof formShares.$inferSelect;

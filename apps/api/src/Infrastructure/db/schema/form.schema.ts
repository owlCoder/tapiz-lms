import {
  pgTable, serial, varchar, integer, boolean, text, json, jsonb, timestamp, index,
} from "drizzle-orm/pg-core";

export const forms = pgTable("forms", {
  id:           serial("id").primaryKey(),
  title:        varchar("title", { length: 200 }).notNull(),
  description:  text("description"),
  publicToken:  varchar("publicToken", { length: 64 }).notNull().unique(),
  isActive:          boolean("isActive").notNull().default(true),
  isResultsPublic:   boolean("isResultsPublic").notNull().default(false),
  openAt:       timestamp("openAt", { withTimezone: true }),
  closeAt:      timestamp("closeAt", { withTimezone: true }),
  assistantId:  integer("assistant_id").notNull(),
  createdAt:    timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_forms_assistant").on(t.assistantId),
  index("idx_forms_created_at").on(t.createdAt),
]);

export const formQuestions = pgTable("form_questions", {
  id:        serial("id").primaryKey(),
  formId:    integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  label:     varchar("label", { length: 300 }).notNull(),
  type:      varchar("type", { length: 20 }).notNull().default("text"),
  required:  boolean("required").notNull().default(false),
  options:   json("options"),
  position:  integer("position").notNull().default(0),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_form_questions_form").on(t.formId),
]);

export const formResponses = pgTable("form_responses", {
  id:          serial("id").primaryKey(),
  formId:      integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  answers:     jsonb("answers").notNull().default({}),
  submittedAt: timestamp("submittedAt", { withTimezone: true }).notNull().defaultNow(),
  ip:          varchar("ip", { length: 45 }),
}, (t) => [
  index("idx_form_responses_form").on(t.formId),
  index("idx_form_responses_form_submitted").on(t.formId, t.submittedAt),
]);

export type FormRow         = typeof forms.$inferSelect;
export type FormQuestionRow = typeof formQuestions.$inferSelect;
export type FormResponseRow = typeof formResponses.$inferSelect;

import { sql } from "drizzle-orm";
import { pgTable, integer, jsonb, timestamp, index, check } from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";
import type { CourseDesignPlan } from "../../../Domain/dto/courseDesign/CourseDesignDto";

export const courseDesigns = pgTable("course_designs", {
  subjectId: integer("subject_id").primaryKey().references(() => subjects.id, { onDelete: "cascade" }),
  publishedPlan: jsonb("published_plan").$type<CourseDesignPlan>().notNull().default({
    prerequisites: [], estimates: [], scheduleChanges: [],
  }),
  draftPlan: jsonb("draft_plan").$type<CourseDesignPlan>(),
  draftBaseVersion: integer("draft_base_version"),
  version: integer("version").notNull().default(1),
  draftAssistantId: integer("draft_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  draftUpdatedAt: timestamp("draft_updated_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_course_designs_draft_updated").on(t.draftUpdatedAt),
  check("ck_course_designs_version_positive", sql`${t.version} > 0`),
  check("ck_course_designs_draft_version_pair", sql`
    (${t.draftPlan} IS NULL AND ${t.draftBaseVersion} IS NULL AND ${t.draftAssistantId} IS NULL AND ${t.draftUpdatedAt} IS NULL)
    OR
    (${t.draftPlan} IS NOT NULL AND ${t.draftBaseVersion} IS NOT NULL AND ${t.draftAssistantId} IS NOT NULL AND ${t.draftUpdatedAt} IS NOT NULL)
  `),
]);

export type CourseDesignRow = typeof courseDesigns.$inferSelect;

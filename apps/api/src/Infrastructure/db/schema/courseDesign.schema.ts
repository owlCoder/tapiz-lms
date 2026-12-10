import { sql } from "drizzle-orm";
import { mysqlTable, int, json, datetime, index, check } from "drizzle-orm/mysql-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";
import type { CourseDesignPlan } from "../../../Domain/dto/courseDesign/CourseDesignDto";

export const courseDesigns = mysqlTable("course_designs", {
  subjectId: int("subject_id").primaryKey().references(() => subjects.id, { onDelete: "cascade" }),
  publishedPlan: json("published_plan").$type<CourseDesignPlan>().notNull().default({
    prerequisites: [], estimates: [], scheduleChanges: [],
  }).$defaultFn(() => ({ prerequisites: [], estimates: [], scheduleChanges: [] })),
  draftPlan: json("draft_plan").$type<CourseDesignPlan>(),
  draftBaseVersion: int("draft_base_version"),
  version: int("version").notNull().default(1),
  // The all-or-none draft CHECK already rejected SET NULL deletion in PostgreSQL.
  // RESTRICT preserves that behavior and is compatible with MySQL CHECK constraints.
  draftAssistantId: int("draft_assistant_id").references(() => assistants.id, { onDelete: "restrict" }),
  draftUpdatedAt: datetime("draft_updated_at", { mode: "date", fsp: 6 }),
  publishedAt: datetime("published_at", { mode: "date", fsp: 6 }),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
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

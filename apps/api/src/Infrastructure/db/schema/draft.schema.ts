import { mysqlTable, int, varchar, json, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const contentDrafts = mysqlTable("content_drafts", {
  id:          int("id").autoincrement().primaryKey(),
  entityType:  varchar("entity_type", { length: 30 }).notNull(), // "post" | "material" | "form"
  entityId:    int("entity_id"),  // NULL for new unsaved drafts
  entityNullGuard: int("entity_null_guard").generatedAlwaysAs(sql`IF(entity_id IS NULL, 1, NULL)`, { mode: "virtual" }),
  assistantId: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subjectId:   int("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  content:     json("content").notNull().default({}).$defaultFn(() => ({})), // { title?, body?, fields?, etc. }
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:   datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  expiresAt:   datetime("expires_at", { mode: "date", fsp: 6 }).notNull().default(sql`(CURRENT_TIMESTAMP(6) + INTERVAL 7 DAY)`).$defaultFn(() => new Date(Date.now() + 7 * 86_400_000)),
}, (t) => [
  // NULL entity_id needs two partial uniques (PostgreSQL NULL ≠ NULL in UNIQUE).
  uniqueIndex("uq_content_drafts_entity_non_null").on(t.entityType, t.entityId, t.assistantId),
  uniqueIndex("uq_content_drafts_entity_null")
    .on(t.entityType, t.assistantId, t.entityNullGuard),
  // Purge cron (DELETE WHERE expires_at < NOW())
  index("idx_drafts_expires_at").on(t.expiresAt),
]);

export type ContentDraftRow = typeof contentDrafts.$inferSelect;

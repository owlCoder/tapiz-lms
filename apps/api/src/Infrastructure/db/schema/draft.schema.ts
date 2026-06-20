import {
  pgTable, serial, integer, varchar, jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const contentDrafts = pgTable("content_drafts", {
  id:          serial("id").primaryKey(),
  entityType:  varchar("entity_type", { length: 30 }).notNull(), // "post" | "material" | "form"
  entityId:    integer("entity_id"),  // NULL for new unsaved drafts
  assistantId: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subjectId:   integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  content:     jsonb("content").notNull().default({}), // { title?, body?, fields?, etc. }
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt:   timestamp("expires_at", { withTimezone: true }).notNull().default(sql`NOW() + INTERVAL '7 days'`),
}, (t) => [
  // NULL entity_id needs two partial uniques (PostgreSQL NULL ≠ NULL in UNIQUE).
  uniqueIndex("uq_content_drafts_entity_non_null")
    .on(t.entityType, t.entityId, t.assistantId)
    .where(sql`${t.entityId} IS NOT NULL`),
  uniqueIndex("uq_content_drafts_entity_null")
    .on(t.entityType, t.assistantId)
    .where(sql`${t.entityId} IS NULL`),
  // Purge cron (DELETE WHERE expires_at < NOW())
  index("idx_drafts_expires_at").on(t.expiresAt),
]);

export type ContentDraftRow = typeof contentDrafts.$inferSelect;

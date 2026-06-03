import {
  pgTable, serial, integer, varchar, jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const contentDrafts = pgTable("content_drafts", {
  id:          serial("id").primaryKey(),
  entityType:  varchar("entity_type", { length: 30 }).notNull(), // "post" | "material" | "form"
  entityId:    integer("entity_id"),  // NULL for new unsaved drafts
  assistantId: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  subjectId:   integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  content:     jsonb("content").notNull(), // { title?, body?, fields?, etc. }
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt:   timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [
  index("idx_drafts_assistant").on(t.assistantId),
  index("idx_drafts_entity").on(t.entityType, t.entityId),
  index("idx_drafts_expires").on(t.expiresAt),
  uniqueIndex("uq_draft_entity_assistant").on(t.entityType, t.entityId, t.assistantId),
]);

export type ContentDraftRow = typeof contentDrafts.$inferSelect;

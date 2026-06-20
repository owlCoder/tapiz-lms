import {
  pgTable, serial, varchar, integer, boolean, text, timestamp, index, uuid,
} from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const materials = pgTable("materials", {
  id:          serial("id").primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  description: text("description").notNull().default(""),
  folder:      varchar("folder", { length: 200 }).notNull().default(""),
  sortOrder:   integer("sortOrder").notNull().default(0),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:          timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:          timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
  publishAt:          timestamp("publish_at", { withTimezone: true }),
  expiresAt:          timestamp("expires_at", { withTimezone: true }),
  lockAfter:          timestamp("lock_after", { withTimezone: true }),
  notifyOnPublish:    boolean("notify_on_publish").notNull().default(false),
  isLocked:           boolean("is_locked").notNull().default(false),
  isPublished:        boolean("is_published").notNull().default(false),
}, (t) => [
  index("idx_materials_subject").on(t.subject_id),
  index("idx_materials_subject_folder").on(t.subject_id, t.folder),
  index("idx_materials_assistant").on(t.assistant_id),
  index("idx_materials_publish_at").on(t.publishAt),
]);

export const materialAttachments = pgTable("material_attachments", {
  id:          serial("id").primaryKey(),
  material_id: integer("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  fileId:      varchar("fileId", { length: 512 }).notNull(),
  fileName:    varchar("fileName", { length: 300 }).notNull(),
  mimeType:    varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:        integer("size").notNull().default(0),
  uploadedAt:  timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_material_attachments_material").on(t.material_id),
]);

export const materialPublicTokens = pgTable("material_public_tokens", {
  id:          serial("id").primaryKey(),
  token:       uuid("token").notNull().unique().defaultRandom(),
  material_id: integer("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  expires_at:  timestamp("expires_at", { withTimezone: true }),
  created_at:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_material_public_tokens_material").on(t.material_id),
  // token lookups served by the UNIQUE(token) constraint — no separate index.
]);

export type MaterialRow                = typeof materials.$inferSelect;
export type MaterialAttachmentRow      = typeof materialAttachments.$inferSelect;
export type MaterialPublicTokenRow     = typeof materialPublicTokens.$inferSelect;

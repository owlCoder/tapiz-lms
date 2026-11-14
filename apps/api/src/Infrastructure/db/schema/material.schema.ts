import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, longtext, datetime, index } from "drizzle-orm/mysql-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const materials = mysqlTable("materials", {
  id:          int("id").autoincrement().primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  description: longtext("description").notNull().default(sql`('')`).$defaultFn(() => ""),
  folder:      varchar("folder", { length: 200 }).notNull().default(""),
  sortOrder:   int("sortOrder").notNull().default(0),
  subject_id:  int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:          datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:          datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  publishAt:          datetime("publish_at", { mode: "date", fsp: 6 }),
  expiresAt:          datetime("expires_at", { mode: "date", fsp: 6 }),
  lockAfter:          datetime("lock_after", { mode: "date", fsp: 6 }),
  notifyOnPublish:    boolean("notify_on_publish").notNull().default(false),
  isLocked:           boolean("is_locked").notNull().default(false),
  isPublished:        boolean("is_published").notNull().default(false),
}, (t) => [
  index("idx_materials_subject").on(t.subject_id),
  index("idx_materials_subject_folder").on(t.subject_id, t.folder),
  index("idx_materials_assistant").on(t.assistant_id),
  index("idx_materials_publish_at").on(t.publishAt),
]);

export const materialAttachments = mysqlTable("material_attachments", {
  id:          int("id").autoincrement().primaryKey(),
  material_id: int("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  fileId:      varchar("fileId", { length: 512 }).notNull(),
  fileName:    varchar("fileName", { length: 300 }).notNull(),
  mimeType:    varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:        int("size").notNull().default(0),
  uploadedAt:  datetime("uploadedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_material_attachments_material").on(t.material_id),
]);

export const materialPublicTokens = mysqlTable("material_public_tokens", {
  id:          int("id").autoincrement().primaryKey(),
  token:       varchar("token", { length: 36 }).notNull().unique().$defaultFn(() => crypto.randomUUID()),
  material_id: int("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  expires_at:  datetime("expires_at", { mode: "date", fsp: 6 }),
  created_at:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_material_public_tokens_material").on(t.material_id),
  // token lookups served by the UNIQUE(token) constraint — no separate index.
]);

export type MaterialRow                = typeof materials.$inferSelect;
export type MaterialAttachmentRow      = typeof materialAttachments.$inferSelect;
export type MaterialPublicTokenRow     = typeof materialPublicTokens.$inferSelect;

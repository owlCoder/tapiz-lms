import {
  pgTable, serial, varchar, integer, timestamp, jsonb, uuid, index, uniqueIndex, check,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

const EMPTY_TIPTAP_DOC: { type: string; content: unknown[] } = { type: "doc", content: [] };

export const documentFolders = pgTable("document_folders", {
  id:           serial("id").primaryKey(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  parent_id:    integer("parent_id").references((): AnyPgColumn => documentFolders.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 200 }).notNull(),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  sort_order:   integer("sort_order").notNull().default(0),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_document_folders_subject").on(t.subject_id),
  index("idx_document_folders_parent").on(t.parent_id),
  index("idx_document_folders_assistant").on(t.assistant_id),
]);

export const documents = pgTable("documents", {
  id:                      serial("id").primaryKey(),
  title:                   varchar("title", { length: 300 }).notNull(),
  subject_id:              integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  folder_id:               integer("folder_id").references(() => documentFolders.id, { onDelete: "set null" }),
  owner_assistant_id:      integer("owner_assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  content:                 jsonb("content").notNull().default(EMPTY_TIPTAP_DOC),
  header_config:           jsonb("header_config").notNull().default({}),
  footer_config:           jsonb("footer_config").notNull().default({}),
  page_config:             jsonb("page_config").notNull().default({}),
  sort_order:              integer("sort_order").notNull().default(0),
  editing_session_id:      uuid("editing_session_id"),
  editing_by_assistant_id: integer("editing_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  editing_expires_at:      timestamp("editing_expires_at", { withTimezone: true }),
  createdAt:               timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:               timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_documents_subject").on(t.subject_id),
  index("idx_documents_folder").on(t.folder_id),
  index("idx_documents_owner").on(t.owner_assistant_id),
  index("idx_documents_editing_expires").on(t.editing_expires_at),
]);

export const documentShares = pgTable("document_shares", {
  id:           serial("id").primaryKey(),
  document_id:  integer("document_id").references(() => documents.id, { onDelete: "cascade" }),
  folder_id:    integer("folder_id").references(() => documentFolders.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    integer("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("document_shares_document_assistant_unique").on(t.document_id, t.assistant_id),
  uniqueIndex("document_shares_folder_assistant_unique").on(t.folder_id, t.assistant_id),
  index("idx_document_shares_assistant").on(t.assistant_id),
  check(
    "document_shares_target_check",
    sql`(${t.document_id} IS NOT NULL) <> (${t.folder_id} IS NOT NULL)`,
  ),
]);

export type DocumentFolderRow = typeof documentFolders.$inferSelect;
export type DocumentRow       = typeof documents.$inferSelect;
export type DocumentShareRow  = typeof documentShares.$inferSelect;

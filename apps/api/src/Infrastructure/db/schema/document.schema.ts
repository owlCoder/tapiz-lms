import { mysqlTable, int, varchar, datetime, json, index, uniqueIndex, check, type AnyMySqlColumn } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

const EMPTY_TIPTAP_DOC: { type: string; content: unknown[] } = { type: "doc", content: [] };

export const documentFolders = mysqlTable("document_folders", {
  id:           int("id").autoincrement().primaryKey(),
  subject_id:   int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  parent_id:    int("parent_id").references((): AnyMySqlColumn => documentFolders.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 200 }).notNull(),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  sort_order:   int("sort_order").notNull().default(0),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_document_folders_subject").on(t.subject_id),
  index("idx_document_folders_parent").on(t.parent_id),
  index("idx_document_folders_assistant").on(t.assistant_id),
]);

export const documents = mysqlTable("documents", {
  id:                      int("id").autoincrement().primaryKey(),
  title:                   varchar("title", { length: 300 }).notNull(),
  subject_id:              int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  folder_id:               int("folder_id").references(() => documentFolders.id, { onDelete: "set null" }),
  owner_assistant_id:      int("owner_assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  /*
   * Inline body. Holds the real content only while `content_file_id` is NULL (no storage service
   * configured, or the last storage write failed); otherwise it is the empty document and the body
   * lives in Tapiz Storage as one JSON object per saved version.
   */
  content:                 json("content").notNull().default(EMPTY_TIPTAP_DOC).$defaultFn(() => EMPTY_TIPTAP_DOC),
  content_file_id:         varchar("content_file_id", { length: 64 }),
  /** Storage scope the object was written under; kept so a later subject move still finds it. */
  content_scope:           varchar("content_scope", { length: 255 }),
  /** Bumped by every content write. Clients send it back as `baseContentVersion` (conflict guard). */
  content_version:         int("content_version").notNull().default(0),
  content_bytes:           int("content_bytes"),
  header_config:           json("header_config").notNull().default({}).$defaultFn(() => ({})),
  footer_config:           json("footer_config").notNull().default({}).$defaultFn(() => ({})),
  page_config:             json("page_config").notNull().default({}).$defaultFn(() => ({})),
  sort_order:              int("sort_order").notNull().default(0),
  editing_session_id:      varchar("editing_session_id", { length: 36 }),
  editing_by_assistant_id: int("editing_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  editing_expires_at:      datetime("editing_expires_at", { mode: "date", fsp: 6 }),
  createdAt:               datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:               datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_documents_subject").on(t.subject_id),
  index("idx_documents_folder").on(t.folder_id),
  index("idx_documents_owner").on(t.owner_assistant_id),
  index("idx_documents_editing_expires").on(t.editing_expires_at),
  index("idx_documents_content_file").on(t.content_file_id),
]);

export const documentShares = mysqlTable("document_shares", {
  id:           int("id").autoincrement().primaryKey(),
  document_id:  int("document_id").references(() => documents.id, { onDelete: "cascade" }),
  folder_id:    int("folder_id").references(() => documentFolders.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    int("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("document_shares_document_assistant_unique").on(t.document_id, t.assistant_id),
  uniqueIndex("document_shares_folder_assistant_unique").on(t.folder_id, t.assistant_id),
  index("idx_document_shares_assistant").on(t.assistant_id),
  check(
    "document_shares_target_check",
    sql`(${t.document_id} IS NOT NULL) <> (${t.folder_id} IS NOT NULL)`,
  ),
]);

/**
 * Faculty-authored document templates, saved from an existing document.
 *
 * Complements the built-in templates in the web app's `documentTemplates.ts`, which are hardcoded
 * starter skeletons shipped with the product. These are user-created and faculty-scoped: an
 * assistant saves a document they have already written as a reusable starting point for colleagues
 * at the same faculty.
 *
 * `faculty_id` is a plain int, not a foreign key, matching `assistants.facultyId` — faculties
 * live in the institution registry (a control-plane domain) while documents are tenant data, and
 * the tenancy rules forbid new SQL joining across that boundary.
 */
export const documentTemplates = mysqlTable("document_templates", {
  id:                 int("id").autoincrement().primaryKey(),
  faculty_id:         int("faculty_id").notNull(),
  name:               varchar("name", { length: 200 }).notNull(),
  description:        varchar("description", { length: 500 }),
  content:            json("content").notNull().default(EMPTY_TIPTAP_DOC).$defaultFn(() => EMPTY_TIPTAP_DOC),
  /*
   * Copied from the source document so a template reproduces its page setup, not just its body.
   * The built-in templates deliberately leave these alone; a saved template is a copy of a real
   * document, so keeping them preserves what the author actually saw.
   */
  header_config:      json("header_config").notNull().default({}).$defaultFn(() => ({})),
  footer_config:      json("footer_config").notNull().default({}).$defaultFn(() => ({})),
  page_config:        json("page_config").notNull().default({}).$defaultFn(() => ({})),
  // Kept on author delete (set null) rather than cascading: a template outlives the person who
  // wrote it, and deleting a departing colleague's account must not remove the faculty's library.
  created_by:         int("created_by").references(() => assistants.id, { onDelete: "set null" }),
  createdAt:          datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:          datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_document_templates_faculty").on(t.faculty_id),
  uniqueIndex("document_templates_faculty_name_unique").on(t.faculty_id, t.name),
]);

export type DocumentFolderRow = typeof documentFolders.$inferSelect;
export type DocumentRow       = typeof documents.$inferSelect;
export type DocumentShareRow  = typeof documentShares.$inferSelect;
export type DocumentTemplateRow = typeof documentTemplates.$inferSelect;

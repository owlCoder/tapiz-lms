import { sql, desc } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, longtext, datetime, index, smallint, primaryKey } from "drizzle-orm/mysql-core";
import { assistants, students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const posts = mysqlTable("posts", {
  id:          int("id").autoincrement().primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  content:     longtext("content").notNull(),
  isPublished: boolean("isPublished").notNull().default(false),
  subject_id:  int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:            datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:            datetime("updatedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  publishAt:            datetime("publish_at", { mode: "date", fsp: 6 }),
  expiresAt:            datetime("expires_at", { mode: "date", fsp: 6 }),
  lockAfter:            datetime("lock_after", { mode: "date", fsp: 6 }),
  notifyOnPublish:      boolean("notify_on_publish").notNull().default(false),
  publishToAllGroups:   boolean("publish_to_all_groups").notNull().default(false),
  pollClosesAt:         datetime("poll_closes_at", { mode: "date", fsp: 6 }),
  // Pin marker. A datetime rather than a boolean so several pinned posts have a stable order
  // among themselves (most recently pinned first) instead of falling back to createdAt.
  // NULL = not pinned, which is every pre-existing row.
  pinnedAt:             datetime("pinned_at", { mode: "date", fsp: 6 }),
}, (t) => [
  index("idx_posts_subject").on(t.subject_id),
  index("idx_posts_subject_created").on(t.subject_id, t.createdAt),
  // Matches the list ordering (pinnedAt DESC NULLS LAST, createdAt DESC) so pinning doesn't
  // turn the paged subject feed into a sort of the whole table.
  index("idx_posts_subject_pinned").on(t.subject_id, desc(t.pinnedAt), desc(t.createdAt)),
  index("idx_posts_assistant").on(t.assistant_id),
  index("idx_posts_publish_at").on(t.publishAt),
]);

/** Poll option belonging to a post. `voteCount` is a denormalized counter, incremented/decremented atomically alongside `poll_votes` writes — list/detail views read only this column, never COUNT(*) over poll_votes. */
export const pollOptions = mysqlTable("poll_options", {
  id:        int("id").autoincrement().primaryKey(),
  post_id:   int("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  label:     varchar("label", { length: 200 }).notNull(),
  position:  smallint("position").notNull().default(0),
  voteCount: int("vote_count").notNull().default(0),
}, (t) => [
  index("idx_poll_options_post").on(t.post_id),
]);

/** One row per student per post — composite PK is the only thing enforcing "one vote per student" (no separate unique index needed). Re-voting UPDATEs this row in place; no history of past votes is kept. */
export const pollVotes = mysqlTable("poll_votes", {
  post_id:    int("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  student_id: int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  option_id:  int("option_id").notNull().references(() => pollOptions.id, { onDelete: "cascade" }),
  votedAt:    datetime("voted_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  primaryKey({ columns: [t.post_id, t.student_id] }),
]);

export const postAttachments = mysqlTable("post_attachments", {
  id:         int("id").autoincrement().primaryKey(),
  post_id:    int("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  fileId:     varchar("fileId", { length: 512 }).notNull(),
  fileName:   varchar("fileName", { length: 300 }).notNull(),
  mimeType:   varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:       int("size").notNull().default(0),
  uploadedAt: datetime("uploadedAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_post_attachments_post").on(t.post_id),
]);

/**
 * Reusable post skeletons owned by one assistant ("Weekly lab reminder", "Exam results are out").
 * Deliberately separate from `content_drafts`, which autosaves one in-progress edit of a specific
 * post — a template is a named starting point applied to many future posts and is never a draft
 * of anything. `content` holds the same rich-longtext JSON `posts.content` does, so applying a
 * template is a plain copy with no transformation.
 */
export const postTemplates = mysqlTable("post_templates", {
  id:           int("id").autoincrement().primaryKey(),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  // NULL preserves legacy account-global templates. Subject-scoped rows are safe rollover input.
  subject_id: int("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 200 }).notNull(),
  title:        varchar("title", { length: 300 }).notNull().default(""),
  content:      longtext("content").notNull(),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_post_templates_assistant").on(t.assistant_id, t.name),
  index("idx_post_templates_subject").on(t.subject_id),
]);

export type PostRow           = typeof posts.$inferSelect;
export type PostTemplateRow   = typeof postTemplates.$inferSelect;
export type PostAttachmentRow = typeof postAttachments.$inferSelect;
export type PollOptionRow     = typeof pollOptions.$inferSelect;
export type PollVoteRow       = typeof pollVotes.$inferSelect;

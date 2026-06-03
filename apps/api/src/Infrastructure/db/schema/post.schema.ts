import {
  pgTable, serial, varchar, integer, boolean, text, timestamp, index,
} from "drizzle-orm/pg-core";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

export const posts = pgTable("posts", {
  id:          serial("id").primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  content:     text("content").notNull(),
  isPublished: boolean("isPublished").notNull().default(false),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:            timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:            timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
  publishAt:            timestamp("publish_at", { withTimezone: true }),
  expiresAt:            timestamp("expires_at", { withTimezone: true }),
  lockAfter:            timestamp("lock_after", { withTimezone: true }),
  notifyOnPublish:      boolean("notify_on_publish").notNull().default(false),
  publishToAllGroups:   boolean("publish_to_all_groups").notNull().default(false),
}, (t) => [
  index("idx_posts_subject").on(t.subject_id),
  index("idx_posts_subject_created").on(t.subject_id, t.createdAt),
  index("idx_posts_assistant").on(t.assistant_id),
  index("idx_posts_publish_at").on(t.publishAt),
]);

export const postAttachments = pgTable("post_attachments", {
  id:         serial("id").primaryKey(),
  post_id:    integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  fileId:     varchar("fileId", { length: 512 }).notNull(),
  fileName:   varchar("fileName", { length: 300 }).notNull(),
  mimeType:   varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:       integer("size").notNull().default(0),
  uploadedAt: timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_post_attachments_post").on(t.post_id),
]);

export type PostRow           = typeof posts.$inferSelect;
export type PostAttachmentRow = typeof postAttachments.$inferSelect;

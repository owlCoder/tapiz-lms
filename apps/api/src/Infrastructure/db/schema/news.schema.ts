import { pgEnum, pgTable, serial, varchar, text, boolean, timestamp, integer, index } from "drizzle-orm/pg-core";
import { superAdmins } from "./auth.schema";

export const newsPostTypeEnum = pgEnum("news_post_type", ["maintenance", "news", "info"]);

export const newsPosts = pgTable("news_posts", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 220 }).notNull(),
  summary: text("summary").notNull(),
  content_markdown: text("content_markdown").notNull(),
  type: newsPostTypeEnum("type").notNull().default("news"),
  is_published: boolean("is_published").notNull().default(false),
  author_id: integer("author_id").references(() => superAdmins.id, { onDelete: "set null" }),
  author_role: varchar("author_role", { length: 30 }).notNull().default("super_admin"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  published_at: timestamp("published_at", { withTimezone: true }),
}, (t) => [
  index("idx_news_posts_published").on(t.is_published, t.published_at),
  index("idx_news_posts_created_at").on(t.created_at),
]);


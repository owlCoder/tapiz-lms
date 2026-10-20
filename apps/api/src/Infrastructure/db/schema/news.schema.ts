import { sql } from "drizzle-orm";
import { mysqlEnum, mysqlTable, int, varchar, longtext, boolean, datetime, index } from "drizzle-orm/mysql-core";
import { superAdmins } from "./auth.schema";

const newsPostTypeValues = ["maintenance", "news", "info"] as const;

export const newsPosts = mysqlTable("news_posts", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 220 }).notNull(),
  summary: longtext("summary").notNull(),
  content_markdown: longtext("content_markdown").notNull(),
  type: mysqlEnum("type", newsPostTypeValues).notNull().default("news"),
  is_published: boolean("is_published").notNull().default(false),
  author_id: int("author_id").references(() => superAdmins.id, { onDelete: "set null" }),
  author_role: varchar("author_role", { length: 30 }).notNull().default("super_admin"),
  created_at: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updated_at: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  published_at: datetime("published_at", { mode: "date", fsp: 6 }),
}, (t) => [
  index("idx_news_posts_published").on(t.is_published, t.published_at),
  index("idx_news_posts_created_at").on(t.created_at),
]);


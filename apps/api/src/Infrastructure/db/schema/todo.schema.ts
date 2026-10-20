import { sql } from "drizzle-orm";
import { mysqlTable, int, longtext, boolean, datetime, index } from "drizzle-orm/mysql-core";
import { assistants } from "./auth.schema";

export const assistantTodos = mysqlTable("assistant_todos", {
  id:           int("id").autoincrement().primaryKey(),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  content:      longtext("content").notNull(),
  is_done:      boolean("is_done").notNull().default(false),
  position:     int("position").notNull().default(0),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_assistant_todos_assistant").on(t.assistant_id),
]);

export type AssistantTodoRow = typeof assistantTodos.$inferSelect;

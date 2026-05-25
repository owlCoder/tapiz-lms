import { pgTable, serial, integer, text, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { assistants } from "@Infrastructure/db/schema/auth.schema";

export const assistantTodos = pgTable("assistant_todos", {
  id:           serial("id").primaryKey(),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  content:      text("content").notNull(),
  is_done:      boolean("is_done").notNull().default(false),
  position:     integer("position").notNull().default(0),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_assistant_todos_assistant").on(t.assistant_id),
]);

export type AssistantTodoRow = typeof assistantTodos.$inferSelect;

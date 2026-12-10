import { sql } from "drizzle-orm";
import { mysqlTable, int, bigint, json, datetime, varchar, uniqueIndex } from "drizzle-orm/mysql-core";

export const planDefinitions = mysqlTable("plan_definitions", {
  id:              int("id").autoincrement().primaryKey(),
  name:            varchar("name", { length: 32 }).notNull(),
  label:           varchar("label", { length: 64 }).notNull(),
  features:        json("features").notNull().$type<string[]>().default([]).$defaultFn(() => []),
  maxSubjects:     int("max_subjects"),
  maxStorageBytes: bigint("max_storage_bytes", { mode: "number" }),
  sortOrder:       int("sort_order").notNull().default(0),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:   datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("plan_definitions_name_unique").on(t.name),
]);

export type PlanDefinitionRow = typeof planDefinitions.$inferSelect;

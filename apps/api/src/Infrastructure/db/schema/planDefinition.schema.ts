import { pgTable, serial, integer, bigint, jsonb, timestamp, varchar, uniqueIndex } from "drizzle-orm/pg-core";

export const planDefinitions = pgTable("plan_definitions", {
  id:              serial("id").primaryKey(),
  name:            varchar("name", { length: 32 }).notNull(),
  label:           varchar("label", { length: 64 }).notNull(),
  features:        jsonb("features").notNull().$type<string[]>().default([]),
  maxSubjects:     integer("max_subjects"),
  maxStorageBytes: bigint("max_storage_bytes", { mode: "number" }),
  sortOrder:       integer("sort_order").notNull().default(0),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("plan_definitions_name_unique").on(t.name),
]);

export type PlanDefinitionRow = typeof planDefinitions.$inferSelect;

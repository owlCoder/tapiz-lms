import { pgTable, serial, varchar, text, integer, boolean, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { apiKeys } from "./apiKey.schema";

export const apiContractVersions = pgTable("api_contract_versions", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull(),
  version: varchar("version", { length: 32 }).notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  releaseAt: timestamp("release_at", { withTimezone: true }).notNull(),
  deprecationAt: timestamp("deprecation_at", { withTimezone: true }),
  sunsetAt: timestamp("sunset_at", { withTimezone: true }),
  migrationUrl: text("migration_url"),
  notes: text("notes"),
  createdBy: integer("created_by").notNull(),
  updatedBy: integer("updated_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_api_contract_versions_slug_version").on(t.slug, t.version),
  index("idx_api_contract_versions_status_release").on(t.status, t.releaseAt),
]);

export const apiContractChanges = pgTable("api_contract_changes", {
  id: serial("id").primaryKey(),
  versionId: integer("version_id").notNull().references(() => apiContractVersions.id, { onDelete: "cascade" }),
  path: varchar("path", { length: 255 }).notNull(),
  field: varchar("field", { length: 255 }),
  changeType: varchar("change_type", { length: 16 }).notNull(),
  breaking: boolean("breaking").notNull().default(false),
  summary: text("summary").notNull(),
  migrationNotes: text("migration_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_api_contract_changes_version").on(t.versionId)]);

export const apiChangeSubscriptions = pgTable("api_change_subscriptions", {
  id: serial("id").primaryKey(),
  apiKeyId: integer("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  channel: varchar("channel", { length: 16 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("uq_api_change_subscriptions_key_channel").on(t.apiKeyId, t.channel)]);

export type ApiContractVersionRow = typeof apiContractVersions.$inferSelect;
export type ApiContractChangeRow = typeof apiContractChanges.$inferSelect;
export type ApiChangeSubscriptionRow = typeof apiChangeSubscriptions.$inferSelect;

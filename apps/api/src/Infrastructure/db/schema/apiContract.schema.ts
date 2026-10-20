import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, boolean, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { apiKeys } from "./apiKey.schema";

export const apiContractVersions = mysqlTable("api_contract_versions", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull(),
  version: varchar("version", { length: 32 }).notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  releaseAt: datetime("release_at", { mode: "date", fsp: 6 }).notNull(),
  deprecationAt: datetime("deprecation_at", { mode: "date", fsp: 6 }),
  sunsetAt: datetime("sunset_at", { mode: "date", fsp: 6 }),
  migrationUrl: longtext("migration_url"),
  notes: longtext("notes"),
  createdBy: int("created_by").notNull(),
  updatedBy: int("updated_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_api_contract_versions_slug_version").on(t.slug, t.version),
  index("idx_api_contract_versions_status_release").on(t.status, t.releaseAt),
]);

export const apiContractChanges = mysqlTable("api_contract_changes", {
  id: int("id").autoincrement().primaryKey(),
  versionId: int("version_id").notNull().references(() => apiContractVersions.id, { onDelete: "cascade" }),
  path: varchar("path", { length: 255 }).notNull(),
  field: varchar("field", { length: 255 }),
  changeType: varchar("change_type", { length: 16 }).notNull(),
  breaking: boolean("breaking").notNull().default(false),
  summary: longtext("summary").notNull(),
  migrationNotes: longtext("migration_notes"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [index("idx_api_contract_changes_version").on(t.versionId)]);

export const apiChangeSubscriptions = mysqlTable("api_change_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  apiKeyId: int("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  channel: varchar("channel", { length: 16 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdBy: int("created_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [uniqueIndex("uq_api_change_subscriptions_key_channel").on(t.apiKeyId, t.channel)]);

export type ApiContractVersionRow = typeof apiContractVersions.$inferSelect;
export type ApiContractChangeRow = typeof apiContractChanges.$inferSelect;
export type ApiChangeSubscriptionRow = typeof apiChangeSubscriptions.$inferSelect;

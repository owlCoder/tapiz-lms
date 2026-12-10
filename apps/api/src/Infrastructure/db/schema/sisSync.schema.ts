import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, boolean, datetime, json, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { faculties } from "./institution.schema";

export const sisConnectors = mysqlTable("sis_connectors", {
  id: int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  provider: varchar("provider", { length: 24 }).notNull(),
  baseUrl: longtext("base_url"),
  endpointPath: varchar("endpoint_path", { length: 200 }).notNull().default("/students"),
  fieldMapping: json("field_mapping").notNull().default({}).$defaultFn(() => ({})),
  schedule: varchar("schedule", { length: 80 }),
  credentialsCiphertext: longtext("credentials_ciphertext"),
  isActive: boolean("is_active").notNull().default(true),
  cursor: longtext("cursor"),
  lastTestAt: datetime("last_test_at", { mode: "date", fsp: 6 }),
  lastRunAt: datetime("last_run_at", { mode: "date", fsp: 6 }),
  lastError: longtext("last_error"),
  createdBy: int("created_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [index("idx_sis_connectors_faculty_active").on(t.facultyId, t.isActive)]);

export const sisEntityMappings = mysqlTable("sis_entity_mappings", {
  id: int("id").autoincrement().primaryKey(),
  connectorId: int("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  localId: int("local_id").notNull(),
  lastSeenAt: datetime("last_seen_at", { mode: "date", fsp: 6 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [uniqueIndex("uq_sis_entity_mappings_connector_entity_external").on(t.connectorId, t.entityType, t.externalId), index("idx_sis_entity_mappings_connector_entity").on(t.connectorId, t.entityType)]);

export const sisSyncRuns = mysqlTable("sis_sync_runs", {
  id: int("id").autoincrement().primaryKey(),
  connectorId: int("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  triggeredBy: int("triggered_by"),
  mode: varchar("mode", { length: 12 }).notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  activeRunGuard: int("active_run_guard").generatedAlwaysAs(sql`IF(status IN ('queued', 'running'), 1, NULL)`, { mode: "virtual" }),
  cursorBefore: longtext("cursor_before"),
  cursorAfter: longtext("cursor_after"),
  counts: json("counts").notNull().default({}).$defaultFn(() => ({})),
  startedAt: datetime("started_at", { mode: "date", fsp: 6 }),
  completedAt: datetime("completed_at", { mode: "date", fsp: 6 }),
  error: longtext("error"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_sis_sync_runs_connector_created").on(t.connectorId, t.createdAt),
  uniqueIndex("uq_sis_sync_runs_active").on(t.connectorId, t.activeRunGuard),
]);

export const sisSyncItems = mysqlTable("sis_sync_items", {
  id: int("id").autoincrement().primaryKey(),
  runId: int("run_id").notNull().references(() => sisSyncRuns.id, { onDelete: "cascade" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  action: varchar("action", { length: 16 }).notNull(),
  localId: int("local_id"),
  details: json("details").notNull().default({}).$defaultFn(() => ({})),
  error: longtext("error"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [index("idx_sis_sync_items_run").on(t.runId)]);

export const sisSyncConflicts = mysqlTable("sis_sync_conflicts", {
  id: int("id").autoincrement().primaryKey(),
  connectorId: int("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  runId: int("run_id").references(() => sisSyncRuns.id, { onDelete: "set null" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  localId: int("local_id"),
  reason: varchar("reason", { length: 80 }).notNull(),
  incoming: json("incoming").notNull().default({}).$defaultFn(() => ({})),
  current: json("current"),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  resolvedBy: int("resolved_by"),
  resolvedAt: datetime("resolved_at", { mode: "date", fsp: 6 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [index("idx_sis_sync_conflicts_connector_status").on(t.connectorId, t.status, t.createdAt)]);

export type SisConnectorRow = typeof sisConnectors.$inferSelect;
export type SisEntityMappingRow = typeof sisEntityMappings.$inferSelect;
export type SisSyncRunRow = typeof sisSyncRuns.$inferSelect;
export type SisSyncItemRow = typeof sisSyncItems.$inferSelect;
export type SisSyncConflictRow = typeof sisSyncConflicts.$inferSelect;

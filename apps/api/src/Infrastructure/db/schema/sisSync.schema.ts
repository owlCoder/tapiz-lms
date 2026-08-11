import { sql } from "drizzle-orm";
import { pgTable, serial, integer, varchar, text, boolean, timestamp, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
import { faculties } from "./institution.schema";

export const sisConnectors = pgTable("sis_connectors", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  provider: varchar("provider", { length: 24 }).notNull(),
  baseUrl: text("base_url"),
  endpointPath: varchar("endpoint_path", { length: 200 }).notNull().default("/students"),
  fieldMapping: jsonb("field_mapping").notNull().default({}),
  schedule: varchar("schedule", { length: 80 }),
  credentialsCiphertext: text("credentials_ciphertext"),
  isActive: boolean("is_active").notNull().default(true),
  cursor: text("cursor"),
  lastTestAt: timestamp("last_test_at", { withTimezone: true }),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_sis_connectors_faculty_active").on(t.facultyId, t.isActive)]);

export const sisEntityMappings = pgTable("sis_entity_mappings", {
  id: serial("id").primaryKey(),
  connectorId: integer("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  localId: integer("local_id").notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("uq_sis_entity_mappings_connector_entity_external").on(t.connectorId, t.entityType, t.externalId), index("idx_sis_entity_mappings_connector_entity").on(t.connectorId, t.entityType)]);

export const sisSyncRuns = pgTable("sis_sync_runs", {
  id: serial("id").primaryKey(),
  connectorId: integer("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  triggeredBy: integer("triggered_by"),
  mode: varchar("mode", { length: 12 }).notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  cursorBefore: text("cursor_before"),
  cursorAfter: text("cursor_after"),
  counts: jsonb("counts").notNull().default({}),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_sis_sync_runs_connector_created").on(t.connectorId, t.createdAt),
  uniqueIndex("uq_sis_sync_runs_active").on(t.connectorId)
    .where(sql`${t.status} IN ('queued', 'running')`),
]);

export const sisSyncItems = pgTable("sis_sync_items", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => sisSyncRuns.id, { onDelete: "cascade" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  action: varchar("action", { length: 16 }).notNull(),
  localId: integer("local_id"),
  details: jsonb("details").notNull().default({}),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_sis_sync_items_run").on(t.runId)]);

export const sisSyncConflicts = pgTable("sis_sync_conflicts", {
  id: serial("id").primaryKey(),
  connectorId: integer("connector_id").notNull().references(() => sisConnectors.id, { onDelete: "cascade" }),
  runId: integer("run_id").references(() => sisSyncRuns.id, { onDelete: "set null" }),
  entityType: varchar("entity_type", { length: 16 }).notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  localId: integer("local_id"),
  reason: varchar("reason", { length: 80 }).notNull(),
  incoming: jsonb("incoming").notNull().default({}),
  current: jsonb("current"),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  resolvedBy: integer("resolved_by"),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_sis_sync_conflicts_connector_status").on(t.connectorId, t.status, t.createdAt)]);

export type SisConnectorRow = typeof sisConnectors.$inferSelect;
export type SisEntityMappingRow = typeof sisEntityMappings.$inferSelect;
export type SisSyncRunRow = typeof sisSyncRuns.$inferSelect;
export type SisSyncItemRow = typeof sisSyncItems.$inferSelect;
export type SisSyncConflictRow = typeof sisSyncConflicts.$inferSelect;

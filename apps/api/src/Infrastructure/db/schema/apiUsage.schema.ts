import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, pgTable, serial, smallint, timestamp, unique, varchar } from "drizzle-orm/pg-core";
import { apiKeys } from "./apiKey.schema";
import { universities, faculties } from "./institution.schema";

export const apiUsageHourly = pgTable("api_usage_hourly", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  apiKeyId: integer("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "set null" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "set null" }),
  bucketStart: timestamp("bucket_start", { withTimezone: true }).notNull(),
  operationId: varchar("operation_id", { length: 120 }).notNull(),
  statusClass: varchar("status_class", { length: 3 }).notNull(),
  requestCount: bigint("request_count", { mode: "number" }).notNull(),
  latencySumMs: bigint("latency_sum_ms", { mode: "number" }).notNull(),
  latencyMaxMs: integer("latency_max_ms").notNull(),
  flushedAt: timestamp("flushed_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("api_usage_hourly_status_class_check", sql`${table.statusClass} IN ('2xx', '3xx', '4xx', '5xx')`),
  check("api_usage_hourly_request_count_check", sql`${table.requestCount} >= 0`),
  check("api_usage_hourly_latency_sum_ms_check", sql`${table.latencySumMs} >= 0`),
  check("api_usage_hourly_latency_max_ms_check", sql`${table.latencyMaxMs} >= 0`),
  unique("uq_api_usage_hourly_bucket").on(table.bucketStart, table.apiKeyId, table.operationId, table.statusClass),
  index("idx_api_usage_hourly_scope_time").on(table.universityId, table.facultyId, table.bucketStart.desc()),
  index("idx_api_usage_hourly_key_time").on(table.apiKeyId, table.bucketStart.desc()),
  index("idx_api_usage_hourly_operation_time").on(table.operationId, table.bucketStart.desc()),
]);

export const apiUsageQuotas = pgTable("api_usage_quotas", {
  id: serial("id").primaryKey(),
  apiKeyId: integer("api_key_id").notNull().unique().references(() => apiKeys.id, { onDelete: "cascade" }),
  monthlyRequestBudget: bigint("monthly_request_budget", { mode: "number" }).notNull(),
  warningThresholds: smallint("warning_thresholds").array().notNull().default(sql`ARRAY[75, 90, 100]`),
  enabled: boolean("enabled").notNull().default(true),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("api_usage_quotas_monthly_request_budget_check", sql`${table.monthlyRequestBudget} > 0`),
  check("chk_api_usage_quota_thresholds", sql`cardinality(${table.warningThresholds}) > 0 AND ${table.warningThresholds} <@ ARRAY[50, 75, 80, 90, 95, 100]::SMALLINT[]`),
]);

export const apiUsageAlerts = pgTable("api_usage_alerts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  apiKeyId: integer("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  periodStart: date("period_start").notNull(),
  threshold: smallint("threshold").notNull(),
  observedRequests: bigint("observed_requests", { mode: "number" }).notNull(),
  budget: bigint("budget", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
  acknowledgedBy: integer("acknowledged_by"),
}, (table) => [
  check("api_usage_alerts_threshold_check", sql`${table.threshold} BETWEEN 1 AND 100`),
  check("api_usage_alerts_observed_requests_check", sql`${table.observedRequests} >= 0`),
  check("api_usage_alerts_budget_check", sql`${table.budget} > 0`),
  unique("uq_api_usage_alert_period").on(table.apiKeyId, table.periodStart, table.threshold),
  index("idx_api_usage_alerts_key_created").on(table.apiKeyId, table.createdAt.desc()),
  index("idx_api_usage_alerts_unacknowledged").on(table.createdAt.desc()).where(sql`${table.acknowledgedAt} IS NULL`),
]);

import { sql, desc } from "drizzle-orm";
import { bigint, boolean, check, date, index, int, json, mysqlTable, smallint, datetime, unique, varchar } from "drizzle-orm/mysql-core";
import { apiKeys } from "./apiKey.schema";
import { universities, faculties } from "./institution.schema";

export const apiUsageHourly = mysqlTable("api_usage_hourly", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  apiKeyId: int("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  universityId: int("university_id").references(() => universities.id, { onDelete: "set null" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "set null" }),
  bucketStart: datetime("bucket_start", { mode: "date", fsp: 6 }).notNull(),
  operationId: varchar("operation_id", { length: 120 }).notNull(),
  statusClass: varchar("status_class", { length: 3 }).notNull(),
  requestCount: bigint("request_count", { mode: "number" }).notNull(),
  latencySumMs: bigint("latency_sum_ms", { mode: "number" }).notNull(),
  latencyMaxMs: int("latency_max_ms").notNull(),
  flushedAt: datetime("flushed_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  check("api_usage_hourly_status_class_check", sql`${table.statusClass} IN ('2xx', '3xx', '4xx', '5xx')`),
  check("api_usage_hourly_request_count_check", sql`${table.requestCount} >= 0`),
  check("api_usage_hourly_latency_sum_ms_check", sql`${table.latencySumMs} >= 0`),
  check("api_usage_hourly_latency_max_ms_check", sql`${table.latencyMaxMs} >= 0`),
  unique("uq_api_usage_hourly_bucket").on(table.bucketStart, table.apiKeyId, table.operationId, table.statusClass),
  index("idx_api_usage_hourly_scope_time").on(table.universityId, table.facultyId, desc(table.bucketStart)),
  index("idx_api_usage_hourly_key_time").on(table.apiKeyId, desc(table.bucketStart)),
  index("idx_api_usage_hourly_operation_time").on(table.operationId, desc(table.bucketStart)),
]);

export const apiUsageQuotas = mysqlTable("api_usage_quotas", {
  id: int("id").autoincrement().primaryKey(),
  apiKeyId: int("api_key_id").notNull().unique().references(() => apiKeys.id, { onDelete: "cascade" }),
  monthlyRequestBudget: bigint("monthly_request_budget", { mode: "number" }).notNull(),
  warningThresholds: json("warning_thresholds").$type<number[]>().notNull().default([75, 90, 100]).$defaultFn(() => [75, 90, 100]),
  enabled: boolean("enabled").notNull().default(true),
  createdBy: int("created_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  check("api_usage_quotas_monthly_request_budget_check", sql`${table.monthlyRequestBudget} > 0`),
  check("chk_api_usage_quota_thresholds", sql`JSON_LENGTH(${table.warningThresholds}) > 0`),
]);

export const apiUsageAlerts = mysqlTable("api_usage_alerts", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  apiKeyId: int("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  periodStart: date("period_start").notNull(),
  threshold: smallint("threshold").notNull(),
  observedRequests: bigint("observed_requests", { mode: "number" }).notNull(),
  budget: bigint("budget", { mode: "number" }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  acknowledgedAt: datetime("acknowledged_at", { mode: "date", fsp: 6 }),
  acknowledgedBy: int("acknowledged_by"),
}, (table) => [
  check("api_usage_alerts_threshold_check", sql`${table.threshold} BETWEEN 1 AND 100`),
  check("api_usage_alerts_observed_requests_check", sql`${table.observedRequests} >= 0`),
  check("api_usage_alerts_budget_check", sql`${table.budget} > 0`),
  unique("uq_api_usage_alert_period").on(table.apiKeyId, table.periodStart, table.threshold),
  index("idx_api_usage_alerts_key_created").on(table.apiKeyId, desc(table.createdAt)),
  index("idx_api_usage_alerts_unacknowledged").on(table.acknowledgedAt, desc(table.createdAt)),
]);

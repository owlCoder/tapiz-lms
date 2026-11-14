import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { apiKeys, apiUsageAlerts, apiUsageQuotas } from "../../db/schema";
import type { IApiUsageRepository, ApiUsageApiKeyBinding } from "../../../Domain/repositories/apiUsage/IApiUsageRepository";
import type { ApiUsageAlert, ApiUsageBucket, ApiUsageFilter, ApiUsageQuota, ApiUsageScope, ApiUsageSeriesPoint, ApiUsageSummary } from "../../../Domain/models/ApiUsage";
import { MessageCode } from "../../../shared/errorCode";
import { type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { mysqlAffectedRows, updateAndReturn } from "../shared/mysqlWrites";
import { mysqlDate } from "../shared/mysqlDates";

const scopeWhere = (scope: ApiUsageScope, alias = "ak") => {
  const clauses = [];
  if (scope.facultyId !== undefined) clauses.push(sql`${sql.raw(alias)}.facultyId = ${scope.facultyId}`);
  if (scope.universityId !== undefined) clauses.push(sql`${sql.raw(alias)}.universityId = ${scope.universityId}`);
  return clauses.length ? sql`AND ${sql.join(clauses, sql` AND `)}` : sql``;
};

function totals(row: Record<string, unknown>) {
  const requests = Number(row.requests ?? 0);
  const latencySumMs = Number(row.latency_sum_ms ?? 0);
  return { requests, success: Number(row.success ?? 0), redirects: Number(row.redirects ?? 0), clientErrors: Number(row.client_errors ?? 0), serverErrors: Number(row.server_errors ?? 0), latencySumMs, latencyMaxMs: Number(row.latency_max_ms ?? 0), averageLatencyMs: requests ? Math.round((latencySumMs / requests) * 100) / 100 : 0 };
}

function alertModel(row: typeof apiUsageAlerts.$inferSelect): ApiUsageAlert {
  return { id: row.id, apiKeyId: row.apiKeyId, periodStart: String(row.periodStart), threshold: row.threshold,
    observedRequests: row.observedRequests, budget: row.budget, createdAt: row.createdAt,
    acknowledgedAt: row.acknowledgedAt, acknowledgedBy: row.acknowledgedBy };
}

function mysqlRows<T>(result: unknown): T[] {
  const [rows] = result as [T[], unknown];
  return rows;
}

export class ApiUsageRepository implements IApiUsageRepository {
  constructor(private readonly db: Db) {}

  upsertHourly(buckets: ApiUsageBucket[]): Promise<Result<number>> {
    return repoTry("ApiUsageRepository.upsertHourly", MessageCode.INTERNAL_ERROR, async () => {
      if (buckets.length === 0) return 0;
      const values = sql.join(buckets.map((bucket) => sql`(${bucket.apiKeyId}, ${bucket.universityId}, ${bucket.facultyId}, ${bucket.bucketStart}, ${bucket.operationId}, ${bucket.statusClass}, ${bucket.requestCount}, ${bucket.latencySumMs}, ${bucket.latencyMaxMs})`), sql`, `);
      await this.db.execute(sql`
        INSERT INTO api_usage_hourly (api_key_id, university_id, faculty_id, bucket_start, operation_id, status_class, request_count, latency_sum_ms, latency_max_ms)
        VALUES ${values}
        ON DUPLICATE KEY UPDATE
          -- Valkey holds an absolute snapshot for this closed bucket. Replays must replace,
          -- not add, otherwise a DB-success/Valkey-delete-timeout would double count usage.
          request_count = VALUES(request_count),
          latency_sum_ms = VALUES(latency_sum_ms),
          latency_max_ms = GREATEST(api_usage_hourly.latency_max_ms, VALUES(latency_max_ms)),
          university_id = COALESCE(VALUES(university_id), api_usage_hourly.university_id),
          faculty_id = COALESCE(VALUES(faculty_id), api_usage_hourly.faculty_id),
          flushed_at = CURRENT_TIMESTAMP(6)
      `);
      // PostgreSQL rowCount counted each inserted/upserted tuple once; MySQL's changed-row
      // count is 0/1/2 depending on duplicate status, so report accepted input buckets.
      return buckets.length;
    });
  }

  getSummary(filter: ApiUsageFilter): Promise<Result<ApiUsageSummary>> {
    return repoTry("ApiUsageRepository.getSummary", MessageCode.INTERNAL_ERROR, async () => {
      const optionalKey = filter.apiKeyId === undefined ? sql`` : sql`AND h.api_key_id = ${filter.apiKeyId}`;
      const operation = filter.operationId ? sql`AND h.operation_id = ${filter.operationId}` : sql``;
      const status = filter.statusClass ? sql`AND h.status_class = ${filter.statusClass}` : sql``;
      const totalsRows = mysqlRows<Record<string, unknown>>(await this.db.execute(sql`
        SELECT COALESCE(SUM(h.request_count), 0) AS requests,
          COALESCE(SUM(CASE WHEN h.status_class = '2xx' THEN h.request_count ELSE 0 END), 0) AS success,
          COALESCE(SUM(CASE WHEN h.status_class = '3xx' THEN h.request_count ELSE 0 END), 0) AS redirects,
          COALESCE(SUM(CASE WHEN h.status_class = '4xx' THEN h.request_count ELSE 0 END), 0) AS client_errors,
          COALESCE(SUM(CASE WHEN h.status_class = '5xx' THEN h.request_count ELSE 0 END), 0) AS server_errors,
          COALESCE(SUM(h.latency_sum_ms), 0) AS latency_sum_ms,
          COALESCE(MAX(h.latency_max_ms), 0) AS latency_max_ms
        FROM api_usage_hourly h JOIN api_keys ak ON ak.id = h.api_key_id
        WHERE h.bucket_start >= ${filter.from} AND h.bucket_start < ${filter.to}
          ${scopeWhere(filter)} ${optionalKey} ${operation} ${status}
      `));
      let quota: ApiUsageSummary["quota"] = null;
      if (filter.apiKeyId !== undefined) {
        const quotaRows = mysqlRows<Record<string, unknown>>(await this.db.execute(sql`
          SELECT q.api_key_id, q.monthly_request_budget, q.enabled,
            COALESCE((SELECT SUM(h.request_count) FROM api_usage_hourly h WHERE h.api_key_id = q.api_key_id AND h.bucket_start >= CAST(DATE_FORMAT(NOW(), '%Y-%m-01') AS DATETIME) AND h.bucket_start < NOW()), 0) AS used
          FROM api_usage_quotas q WHERE q.api_key_id = ${filter.apiKeyId}
        `));
        const row = quotaRows[0];
        if (row) {
          const used = Number(row.used ?? 0); const budget = Number(row.monthly_request_budget);
          quota = { apiKeyId: Number(row.api_key_id), budget, used, percentage: Math.round((used / budget) * 10000) / 100, enabled: Boolean(row.enabled) };
        }
      }
      return { from: filter.from, to: filter.to, totals: totals(totalsRows[0] ?? {}), quota };
    });
  }

  getSeries(filter: ApiUsageFilter): Promise<Result<ApiUsageSeriesPoint[]>> {
    return repoTry("ApiUsageRepository.getSeries", MessageCode.INTERNAL_ERROR, async () => {
      const optionalKey = filter.apiKeyId === undefined ? sql`` : sql`AND h.api_key_id = ${filter.apiKeyId}`;
      const operation = filter.operationId ? sql`AND h.operation_id = ${filter.operationId}` : sql``;
      const status = filter.statusClass ? sql`AND h.status_class = ${filter.statusClass}` : sql``;
      const rows = mysqlRows<Record<string, unknown>>(await this.db.execute(sql`
        SELECT h.bucket_start, COALESCE(SUM(h.request_count), 0) requests,
          COALESCE(SUM(CASE WHEN h.status_class = '2xx' THEN h.request_count ELSE 0 END), 0) success,
          COALESCE(SUM(CASE WHEN h.status_class = '3xx' THEN h.request_count ELSE 0 END), 0) redirects,
          COALESCE(SUM(CASE WHEN h.status_class = '4xx' THEN h.request_count ELSE 0 END), 0) client_errors,
          COALESCE(SUM(CASE WHEN h.status_class = '5xx' THEN h.request_count ELSE 0 END), 0) server_errors,
          COALESCE(SUM(h.latency_sum_ms), 0) latency_sum_ms, COALESCE(MAX(h.latency_max_ms), 0) latency_max_ms
        FROM api_usage_hourly h JOIN api_keys ak ON ak.id = h.api_key_id
        WHERE h.bucket_start >= ${filter.from} AND h.bucket_start < ${filter.to}
          ${scopeWhere(filter)} ${optionalKey} ${operation} ${status}
        GROUP BY h.bucket_start ORDER BY h.bucket_start
      `));
      return rows.map((row) => ({ bucketStart: mysqlDate(String(row.bucket_start)), ...totals(row) }));
    });
  }

  getApiKeyBinding(id: number): Promise<Result<ApiUsageApiKeyBinding | null>> {
    return repoTry("ApiUsageRepository.getApiKeyBinding", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ id: apiKeys.id, universityId: apiKeys.universityId, facultyId: apiKeys.facultyId, revokedAt: apiKeys.revokedAt })
        .from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
      return row ?? null;
    });
  }

  getQuota(apiKeyId: number): Promise<Result<ApiUsageQuota | null>> {
    return repoTry("ApiUsageRepository.getQuota", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(apiUsageQuotas).where(eq(apiUsageQuotas.apiKeyId, apiKeyId)).limit(1);
      return row ? { apiKeyId: row.apiKeyId, monthlyRequestBudget: row.monthlyRequestBudget, warningThresholds: row.warningThresholds, enabled: row.enabled, createdBy: row.createdBy, createdAt: row.createdAt, updatedAt: row.updatedAt } : null;
    });
  }

  upsertQuota(apiKeyId: number, budget: number, thresholds: number[], enabled: boolean, actorId: number): Promise<Result<ApiUsageQuota>> {
    return repoTry("ApiUsageRepository.upsertQuota", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        await tx.insert(apiUsageQuotas).values({ apiKeyId, monthlyRequestBudget: budget, warningThresholds: thresholds, enabled, createdBy: actorId })
          .onDuplicateKeyUpdate({ set: { monthlyRequestBudget: budget, warningThresholds: thresholds, enabled, updatedAt: new Date() } });
        const [row] = await tx.select().from(apiUsageQuotas).where(eq(apiUsageQuotas.apiKeyId, apiKeyId)).for("update");
        if (!row) throw new Error(`Could not read API usage quota for key ${apiKeyId}`);
        return { apiKeyId: row.apiKeyId, monthlyRequestBudget: row.monthlyRequestBudget, warningThresholds: row.warningThresholds, enabled: row.enabled, createdBy: row.createdBy, createdAt: row.createdAt, updatedAt: row.updatedAt };
      });
    });
  }

  listAlerts(scope: ApiUsageScope, apiKeyId?: number, includeAcknowledged = false): Promise<Result<ApiUsageAlert[]>> {
    return repoTry("ApiUsageRepository.listAlerts", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [];
      if (apiKeyId !== undefined) conditions.push(eq(apiUsageAlerts.apiKeyId, apiKeyId));
      if (!includeAcknowledged) conditions.push(sql`${apiUsageAlerts.acknowledgedAt} IS NULL`);
      if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));
      if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
      const rows = await this.db.select({ alert: apiUsageAlerts }).from(apiUsageAlerts)
        .innerJoin(apiKeys, eq(apiKeys.id, apiUsageAlerts.apiKeyId))
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(sql`${apiUsageAlerts.createdAt} DESC`).limit(500);
      return rows.map(({ alert }) => alertModel(alert));
    });
  }

  acknowledgeAlert(id: number, scope: ApiUsageScope, actorId: number): Promise<Result<ApiUsageAlert | null>> {
    return repoTry("ApiUsageRepository.acknowledgeAlert", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        const conditions = [eq(apiUsageAlerts.id, id)];
        if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));
        if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
        const [binding] = await tx.select({ id: apiUsageAlerts.id }).from(apiUsageAlerts)
          .innerJoin(apiKeys, eq(apiKeys.id, apiUsageAlerts.apiKeyId))
          .where(and(...conditions)).limit(1).for("update");
        if (!binding) return null;
        const [row] = await updateAndReturn(tx, apiUsageAlerts, {
          acknowledgedAt: sql`COALESCE(${apiUsageAlerts.acknowledgedAt}, CURRENT_TIMESTAMP(6))`,
          acknowledgedBy: sql`COALESCE(${apiUsageAlerts.acknowledgedBy}, ${actorId})`,
        }, eq(apiUsageAlerts.id, id));
        return row ? alertModel(row) : null;
      });
    });
  }

  createCrossedThresholdAlerts(apiKeyIds: number[], periodStart: string): Promise<Result<number>> {
    return repoTry("ApiUsageRepository.createCrossedThresholdAlerts", MessageCode.INTERNAL_ERROR, async () => {
      if (apiKeyIds.length === 0) return 0;
      const result = await this.db.execute(sql`
        INSERT INTO api_usage_alerts (api_key_id, period_start, threshold, observed_requests, budget)
        WITH RECURSIVE usage_by_key AS (
          SELECT api_key_id, SUM(request_count) AS observed_requests
          FROM api_usage_hourly
          WHERE bucket_start >= CAST(${periodStart} AS DATE)
            AND bucket_start < DATE_ADD(CAST(${periodStart} AS DATE), INTERVAL 1 MONTH)
            AND api_key_id IN (${sql.join(apiKeyIds.map((id) => sql`${id}`), sql`, `)})
          GROUP BY api_key_id
        ), threshold_positions (api_key_id, threshold_index, threshold_count) AS (
          SELECT q.api_key_id, 0, JSON_LENGTH(q.warning_thresholds)
          FROM api_usage_quotas q JOIN usage_by_key u ON u.api_key_id = q.api_key_id
          WHERE q.enabled AND JSON_TYPE(q.warning_thresholds) = 'ARRAY'
            AND JSON_LENGTH(q.warning_thresholds) > 0
          UNION ALL
          SELECT api_key_id, threshold_index + 1, threshold_count
          FROM threshold_positions WHERE threshold_index + 1 < threshold_count
        ), thresholds AS (
          SELECT q.api_key_id, q.monthly_request_budget, u.observed_requests,
            CAST(JSON_UNQUOTE(JSON_EXTRACT(q.warning_thresholds, CONCAT('$[', p.threshold_index, ']'))) AS SIGNED) AS threshold
          FROM threshold_positions p
          JOIN api_usage_quotas q ON q.api_key_id = p.api_key_id
          JOIN usage_by_key u ON u.api_key_id = p.api_key_id
        )
        SELECT api_key_id, CAST(${periodStart} AS DATE), threshold, observed_requests, monthly_request_budget
        FROM thresholds
        WHERE observed_requests >= CEIL(monthly_request_budget * threshold / 100.0)
        ON DUPLICATE KEY UPDATE api_key_id = VALUES(api_key_id)
      `);
      return mysqlAffectedRows(result);
    });
  }
}

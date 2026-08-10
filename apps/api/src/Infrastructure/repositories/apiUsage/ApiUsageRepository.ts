import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { IApiUsageRepository, ApiUsageApiKeyBinding } from "../../../Domain/repositories/apiUsage/IApiUsageRepository";
import type { ApiUsageAlert, ApiUsageBucket, ApiUsageFilter, ApiUsageQuota, ApiUsageScope, ApiUsageSeriesPoint, ApiUsageSummary } from "../../../Domain/models/ApiUsage";
import { MessageCode } from "../../../shared/errorCode";
import { type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";

const scopeWhere = (scope: ApiUsageScope, alias = "ak") => {
  const clauses = [];
  if (scope.facultyId !== undefined) clauses.push(sql`${sql.raw(alias)}."facultyId" = ${scope.facultyId}`);
  if (scope.universityId !== undefined) clauses.push(sql`${sql.raw(alias)}."universityId" = ${scope.universityId}`);
  return clauses.length ? sql`AND ${sql.join(clauses, sql` AND `)}` : sql``;
};

function totals(row: Record<string, unknown>) {
  const requests = Number(row.requests ?? 0);
  const latencySumMs = Number(row.latency_sum_ms ?? 0);
  return { requests, success: Number(row.success ?? 0), redirects: Number(row.redirects ?? 0), clientErrors: Number(row.client_errors ?? 0), serverErrors: Number(row.server_errors ?? 0), latencySumMs, latencyMaxMs: Number(row.latency_max_ms ?? 0), averageLatencyMs: requests ? Math.round((latencySumMs / requests) * 100) / 100 : 0 };
}

export class ApiUsageRepository implements IApiUsageRepository {
  constructor(private readonly db: Db) {}

  upsertHourly(buckets: ApiUsageBucket[]): Promise<Result<number>> {
    return repoTry("ApiUsageRepository.upsertHourly", MessageCode.INTERNAL_ERROR, async () => {
      if (buckets.length === 0) return 0;
      const values = sql.join(buckets.map((bucket) => sql`(${bucket.apiKeyId}, ${bucket.universityId}, ${bucket.facultyId}, ${bucket.bucketStart}, ${bucket.operationId}, ${bucket.statusClass}, ${bucket.requestCount}, ${bucket.latencySumMs}, ${bucket.latencyMaxMs})`), sql`, `);
      const result = await this.db.execute(sql`
        INSERT INTO api_usage_hourly (api_key_id, university_id, faculty_id, bucket_start, operation_id, status_class, request_count, latency_sum_ms, latency_max_ms)
        VALUES ${values}
        ON CONFLICT (bucket_start, api_key_id, operation_id, status_class) DO UPDATE SET
          -- Valkey holds an absolute snapshot for this closed bucket. Replays must replace,
          -- not add, otherwise a DB-success/Valkey-delete-timeout would double count usage.
          request_count = EXCLUDED.request_count,
          latency_sum_ms = EXCLUDED.latency_sum_ms,
          latency_max_ms = GREATEST(api_usage_hourly.latency_max_ms, EXCLUDED.latency_max_ms),
          university_id = COALESCE(EXCLUDED.university_id, api_usage_hourly.university_id),
          faculty_id = COALESCE(EXCLUDED.faculty_id, api_usage_hourly.faculty_id),
          flushed_at = NOW()
      `);
      return result.rowCount ?? buckets.length;
    });
  }

  getSummary(filter: ApiUsageFilter): Promise<Result<ApiUsageSummary>> {
    return repoTry("ApiUsageRepository.getSummary", MessageCode.INTERNAL_ERROR, async () => {
      const optionalKey = filter.apiKeyId === undefined ? sql`` : sql`AND h.api_key_id = ${filter.apiKeyId}`;
      const operation = filter.operationId ? sql`AND h.operation_id = ${filter.operationId}` : sql``;
      const status = filter.statusClass ? sql`AND h.status_class = ${filter.statusClass}` : sql``;
      const totalsResult = await this.db.execute(sql`
        SELECT COALESCE(SUM(h.request_count), 0) AS requests,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '2xx'), 0) AS success,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '3xx'), 0) AS redirects,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '4xx'), 0) AS client_errors,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '5xx'), 0) AS server_errors,
          COALESCE(SUM(h.latency_sum_ms), 0) AS latency_sum_ms,
          COALESCE(MAX(h.latency_max_ms), 0) AS latency_max_ms
        FROM api_usage_hourly h JOIN api_keys ak ON ak.id = h.api_key_id
        WHERE h.bucket_start >= ${filter.from} AND h.bucket_start < ${filter.to}
          ${scopeWhere(filter)} ${optionalKey} ${operation} ${status}
      `);
      let quota: ApiUsageSummary["quota"] = null;
      if (filter.apiKeyId !== undefined) {
        const quotaResult = await this.db.execute(sql`
          SELECT q.api_key_id, q.monthly_request_budget, q.enabled,
            COALESCE((SELECT SUM(h.request_count) FROM api_usage_hourly h WHERE h.api_key_id = q.api_key_id AND h.bucket_start >= date_trunc('month', NOW()) AND h.bucket_start < NOW()), 0) AS used
          FROM api_usage_quotas q WHERE q.api_key_id = ${filter.apiKeyId}
        `);
        const row = quotaResult.rows[0] as Record<string, unknown> | undefined;
        if (row) {
          const used = Number(row.used ?? 0); const budget = Number(row.monthly_request_budget);
          quota = { apiKeyId: Number(row.api_key_id), budget, used, percentage: Math.round((used / budget) * 10000) / 100, enabled: Boolean(row.enabled) };
        }
      }
      return { from: filter.from, to: filter.to, totals: totals((totalsResult.rows[0] ?? {}) as Record<string, unknown>), quota };
    });
  }

  getSeries(filter: ApiUsageFilter): Promise<Result<ApiUsageSeriesPoint[]>> {
    return repoTry("ApiUsageRepository.getSeries", MessageCode.INTERNAL_ERROR, async () => {
      const optionalKey = filter.apiKeyId === undefined ? sql`` : sql`AND h.api_key_id = ${filter.apiKeyId}`;
      const operation = filter.operationId ? sql`AND h.operation_id = ${filter.operationId}` : sql``;
      const status = filter.statusClass ? sql`AND h.status_class = ${filter.statusClass}` : sql``;
      const result = await this.db.execute(sql`
        SELECT h.bucket_start, COALESCE(SUM(h.request_count), 0) requests,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '2xx'), 0) success,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '3xx'), 0) redirects,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '4xx'), 0) client_errors,
          COALESCE(SUM(h.request_count) FILTER (WHERE h.status_class = '5xx'), 0) server_errors,
          COALESCE(SUM(h.latency_sum_ms), 0) latency_sum_ms, COALESCE(MAX(h.latency_max_ms), 0) latency_max_ms
        FROM api_usage_hourly h JOIN api_keys ak ON ak.id = h.api_key_id
        WHERE h.bucket_start >= ${filter.from} AND h.bucket_start < ${filter.to}
          ${scopeWhere(filter)} ${optionalKey} ${operation} ${status}
        GROUP BY h.bucket_start ORDER BY h.bucket_start
      `);
      return (result.rows as Array<Record<string, unknown>>).map((row) => ({ bucketStart: new Date(String(row.bucket_start)), ...totals(row) }));
    });
  }

  getApiKeyBinding(id: number): Promise<Result<ApiUsageApiKeyBinding | null>> {
    return repoTry("ApiUsageRepository.getApiKeyBinding", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`SELECT id, "universityId" AS university_id, "facultyId" AS faculty_id, "revokedAt" AS revoked_at FROM api_keys WHERE id = ${id}`);
      const row = result.rows[0] as Record<string, unknown> | undefined;
      return row ? { id: Number(row.id), universityId: row.university_id == null ? null : Number(row.university_id), facultyId: row.faculty_id == null ? null : Number(row.faculty_id), revokedAt: row.revoked_at == null ? null : new Date(String(row.revoked_at)) } : null;
    });
  }

  getQuota(apiKeyId: number): Promise<Result<ApiUsageQuota | null>> {
    return repoTry("ApiUsageRepository.getQuota", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`SELECT * FROM api_usage_quotas WHERE api_key_id = ${apiKeyId}`);
      const row = result.rows[0] as Record<string, unknown> | undefined;
      return row ? { apiKeyId: Number(row.api_key_id), monthlyRequestBudget: Number(row.monthly_request_budget), warningThresholds: (row.warning_thresholds as number[]).map(Number), enabled: Boolean(row.enabled), createdBy: Number(row.created_by), createdAt: new Date(String(row.created_at)), updatedAt: new Date(String(row.updated_at)) } : null;
    });
  }

  upsertQuota(apiKeyId: number, budget: number, thresholds: number[], enabled: boolean, actorId: number): Promise<Result<ApiUsageQuota>> {
    return repoTry("ApiUsageRepository.upsertQuota", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`
        INSERT INTO api_usage_quotas (api_key_id, monthly_request_budget, warning_thresholds, enabled, created_by)
        VALUES (${apiKeyId}, ${budget}, ${thresholds}::smallint[], ${enabled}, ${actorId})
        ON CONFLICT (api_key_id) DO UPDATE SET monthly_request_budget = EXCLUDED.monthly_request_budget, warning_thresholds = EXCLUDED.warning_thresholds, enabled = EXCLUDED.enabled, updated_at = NOW()
        RETURNING *
      `);
      const row = result.rows[0] as Record<string, unknown>;
      return { apiKeyId: Number(row.api_key_id), monthlyRequestBudget: Number(row.monthly_request_budget), warningThresholds: (row.warning_thresholds as number[]).map(Number), enabled: Boolean(row.enabled), createdBy: Number(row.created_by), createdAt: new Date(String(row.created_at)), updatedAt: new Date(String(row.updated_at)) };
    });
  }

  listAlerts(scope: ApiUsageScope, apiKeyId?: number, includeAcknowledged = false): Promise<Result<ApiUsageAlert[]>> {
    return repoTry("ApiUsageRepository.listAlerts", MessageCode.INTERNAL_ERROR, async () => {
      const key = apiKeyId === undefined ? sql`` : sql`AND a.api_key_id = ${apiKeyId}`;
      const acknowledged = includeAcknowledged ? sql`` : sql`AND a.acknowledged_at IS NULL`;
      const result = await this.db.execute(sql`SELECT a.* FROM api_usage_alerts a JOIN api_keys ak ON ak.id = a.api_key_id WHERE TRUE ${scopeWhere(scope)} ${key} ${acknowledged} ORDER BY a.created_at DESC LIMIT 500`);
      return (result.rows as Array<Record<string, unknown>>).map((row) => ({ id: Number(row.id), apiKeyId: Number(row.api_key_id), periodStart: String(row.period_start), threshold: Number(row.threshold), observedRequests: Number(row.observed_requests), budget: Number(row.budget), createdAt: new Date(String(row.created_at)), acknowledgedAt: row.acknowledged_at == null ? null : new Date(String(row.acknowledged_at)), acknowledgedBy: row.acknowledged_by == null ? null : Number(row.acknowledged_by) }));
    });
  }

  acknowledgeAlert(id: number, scope: ApiUsageScope, actorId: number): Promise<Result<ApiUsageAlert | null>> {
    return repoTry("ApiUsageRepository.acknowledgeAlert", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`UPDATE api_usage_alerts a SET acknowledged_at = COALESCE(a.acknowledged_at, NOW()), acknowledged_by = COALESCE(a.acknowledged_by, ${actorId}) WHERE a.id = ${id} AND EXISTS (SELECT 1 FROM api_keys ak WHERE ak.id = a.api_key_id ${scopeWhere(scope)}) RETURNING a.*`);
      const row = result.rows[0] as Record<string, unknown> | undefined;
      return row ? { id: Number(row.id), apiKeyId: Number(row.api_key_id), periodStart: String(row.period_start), threshold: Number(row.threshold), observedRequests: Number(row.observed_requests), budget: Number(row.budget), createdAt: new Date(String(row.created_at)), acknowledgedAt: row.acknowledged_at == null ? null : new Date(String(row.acknowledged_at)), acknowledgedBy: row.acknowledged_by == null ? null : Number(row.acknowledged_by) } : null;
    });
  }

  createCrossedThresholdAlerts(apiKeyIds: number[], periodStart: string): Promise<Result<number>> {
    return repoTry("ApiUsageRepository.createCrossedThresholdAlerts", MessageCode.INTERNAL_ERROR, async () => {
      if (apiKeyIds.length === 0) return 0;
      const ids = sql.join(apiKeyIds.map((id) => sql`${id}`), sql`, `);
      const result = await this.db.execute(sql`
        INSERT INTO api_usage_alerts (api_key_id, period_start, threshold, observed_requests, budget)
        SELECT q.api_key_id, ${periodStart}::date, threshold, u.observed_requests, q.monthly_request_budget
        FROM api_usage_quotas q
        JOIN (SELECT api_key_id, SUM(request_count)::bigint observed_requests FROM api_usage_hourly WHERE bucket_start >= ${periodStart}::date AND bucket_start < ${periodStart}::date + INTERVAL '1 month' AND api_key_id IN (${ids}) GROUP BY api_key_id) u ON u.api_key_id = q.api_key_id
        CROSS JOIN LATERAL unnest(q.warning_thresholds) threshold
        WHERE q.enabled AND u.observed_requests >= CEIL(q.monthly_request_budget * threshold / 100.0)
        ON CONFLICT (api_key_id, period_start, threshold) DO NOTHING
      `);
      return result.rowCount ?? 0;
    });
  }
}

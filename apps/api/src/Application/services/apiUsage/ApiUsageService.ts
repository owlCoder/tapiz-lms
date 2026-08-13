import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IApiUsageRepository } from "../../../Domain/repositories/apiUsage/IApiUsageRepository";
import type { IApiUsageService, ApiUsageRecordInput, SetQuotaInput } from "../../../Domain/services/apiUsage/IApiUsageService";
import type { ApiUsageAlert, ApiUsageFilter, ApiUsageQuota, ApiUsageScope, ApiUsageSeriesPoint, ApiUsageSummary } from "../../../Domain/models/ApiUsage";
import type { IApiUsageCounterStore } from "../../../Infrastructure/cache/apiUsageCounters";
import { counterKey, hourStart } from "../../../Infrastructure/cache/apiUsageCounters";

function ownsBinding(binding: { universityId: number | null; facultyId: number | null }, scope: ApiUsageScope): boolean {
  if (scope.universityId !== undefined && binding.universityId !== scope.universityId) return false;
  if (scope.facultyId !== undefined && binding.facultyId !== scope.facultyId) return false;
  return true;
}

export class ApiUsageService implements IApiUsageService {
  constructor(private readonly repo: IApiUsageRepository, private readonly counters: IApiUsageCounterStore) {}

  async record(input: ApiUsageRecordInput): Promise<Result<void>> {
    if (!Number.isInteger(input.apiKeyId) || input.apiKeyId <= 0 || !input.operationId || input.operationId.length > 120) return ErrCode(MessageCode.INVALID_REQUEST);
    if (!Number.isFinite(input.requestCount) || input.requestCount <= 0 || input.requestCount > 1000) return ErrCode(MessageCode.INVALID_REQUEST);
    if (!Number.isFinite(input.latencySumMs) || input.latencySumMs < 0 || !Number.isFinite(input.latencyMaxMs) || input.latencyMaxMs < 0) return ErrCode(MessageCode.INVALID_REQUEST);
    await this.counters.increment({ ...input, requestCount: Math.round(input.requestCount), latencySumMs: Math.round(input.latencySumMs), latencyMaxMs: Math.round(input.latencyMaxMs) }).catch(() => {
      // Telemetry is deliberately fail-open. API usage must never turn an integration response into an outage.
    });
    return Ok(undefined);
  }

  getSummary(filter: ApiUsageFilter): Promise<Result<ApiUsageSummary>> {
    return this.repo.getSummary(filter);
  }

  getSeries(filter: ApiUsageFilter): Promise<Result<ApiUsageSeriesPoint[]>> {
    return this.repo.getSeries(filter);
  }

  async getApiKeyDetails(apiKeyId: number, filter: Omit<ApiUsageFilter, "apiKeyId">): Promise<Result<ApiUsageSummary>> {
    const binding = await this.repo.getApiKeyBinding(apiKeyId);
    if (!binding.ok) return binding;
    if (!binding.value || !ownsBinding(binding.value, filter) || binding.value.revokedAt) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    return this.repo.getSummary({ ...filter, apiKeyId });
  }

  async getQuota(apiKeyId: number, scope: ApiUsageScope = {}): Promise<Result<ApiUsageQuota | null>> {
    const binding = await this.repo.getApiKeyBinding(apiKeyId);
    if (!binding.ok) return binding;
    if (!binding.value || binding.value.revokedAt || !ownsBinding(binding.value, scope)) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    return this.repo.getQuota(apiKeyId);
  }

  async setQuota(input: SetQuotaInput): Promise<Result<ApiUsageQuota>> {
    const { apiKeyId, budget, thresholds, enabled, actorId, scope } = input;
    const allowedThresholds = new Set([50, 75, 80, 90, 95, 100]);
    if (!Number.isInteger(budget) || budget <= 0 || budget > 2_147_483_647 || thresholds.length === 0 || thresholds.some((threshold) => !allowedThresholds.has(threshold))) return ErrCode(MessageCode.INVALID_REQUEST);
    const binding = await this.repo.getApiKeyBinding(apiKeyId);
    if (!binding.ok) return binding;
    if (!binding.value || binding.value.revokedAt || !ownsBinding(binding.value, scope)) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    return this.repo.upsertQuota(apiKeyId, budget, [...new Set(thresholds)].sort((a, b) => a - b), enabled, actorId);
  }

  listAlerts(scope: ApiUsageScope, apiKeyId?: number, includeAcknowledged = false): Promise<Result<ApiUsageAlert[]>> {
    return this.repo.listAlerts(scope, apiKeyId, includeAcknowledged);
  }

  acknowledgeAlert(id: number, scope: ApiUsageScope, actorId: number): Promise<Result<ApiUsageAlert | null>> {
    return this.repo.acknowledgeAlert(id, scope, actorId);
  }

  async flushCompletedHour(now = new Date()): Promise<Result<{ bucketStart: Date; buckets: number; alertsCreated: number }>> {
    const bucketStart = new Date(hourStart(now).getTime() - 3_600_000);
    const token = await this.counters.acquireFlushLock(bucketStart);
    if (!token) return Ok({ bucketStart, buckets: 0, alertsCreated: 0 });
    try {
      const snapshots = await this.counters.readBucket(bucketStart);
      if (snapshots.length === 0) return Ok({ bucketStart, buckets: 0, alertsCreated: 0 });
      const persisted = await this.repo.upsertHourly(snapshots);
      if (!persisted.ok) return persisted;
      const periodStart = new Date(Date.UTC(bucketStart.getUTCFullYear(), bucketStart.getUTCMonth(), 1)).toISOString().slice(0, 10);
      const alerts = await this.repo.createCrossedThresholdAlerts([...new Set(snapshots.map((item) => item.apiKeyId))], periodStart);
      if (!alerts.ok) return alerts;
      await this.counters.deleteBucket(bucketStart, snapshots.map((snapshot) => counterKey(snapshot)));
      return Ok({ bucketStart, buckets: persisted.value, alertsCreated: alerts.value });
    } finally {
      await this.counters.releaseFlushLock(bucketStart, token).catch(() => undefined);
    }
  }

}

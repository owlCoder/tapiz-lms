import type { Result } from "../../../shared/result";
import type { ApiUsageAlert, ApiUsageBucket, ApiUsageFilter, ApiUsageQuota, ApiUsageScope, ApiUsageSeriesPoint, ApiUsageSummary } from "../../models/ApiUsage";

export interface ApiUsageApiKeyBinding {
  id: number;
  universityId: number | null;
  facultyId: number | null;
  revokedAt: Date | null;
}
export interface IApiUsageRepository {
  upsertHourly(buckets: ApiUsageBucket[]): Promise<Result<number>>;
  getSummary(filter: ApiUsageFilter): Promise<Result<ApiUsageSummary>>;
  getSeries(filter: ApiUsageFilter): Promise<Result<ApiUsageSeriesPoint[]>>;
  getApiKeyBinding(id: number): Promise<Result<ApiUsageApiKeyBinding | null>>;
  getQuota(apiKeyId: number): Promise<Result<ApiUsageQuota | null>>;
  upsertQuota(apiKeyId: number, budget: number, thresholds: number[], enabled: boolean, actorId: number): Promise<Result<ApiUsageQuota>>;
  listAlerts(scope: ApiUsageScope, apiKeyId?: number, includeAcknowledged?: boolean): Promise<Result<ApiUsageAlert[]>>;
  acknowledgeAlert(id: number, scope: ApiUsageScope, actorId: number): Promise<Result<ApiUsageAlert | null>>;
  createCrossedThresholdAlerts(apiKeyIds: number[], periodStart: string): Promise<Result<number>>;
}

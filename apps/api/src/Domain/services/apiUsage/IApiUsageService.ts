import type { Result } from "../../../shared/result";
import type { ApiUsageAlert, ApiUsageBucket, ApiUsageFilter, ApiUsageQuota, ApiUsageScope, ApiUsageSeriesPoint, ApiUsageSummary } from "../../models/ApiUsage";

export interface ApiUsageRecordInput extends Omit<ApiUsageBucket, "bucketStart"> {
  bucketStart: Date;
}

export interface SetQuotaInput {
  apiKeyId: number;
  budget: number;
  thresholds: number[];
  enabled: boolean;
  actorId: number;
  scope: ApiUsageScope;
}

export interface IApiUsageService {
  record(input: ApiUsageRecordInput): Promise<Result<void>>;
  getSummary(filter: ApiUsageFilter): Promise<Result<ApiUsageSummary>>;
  getSeries(filter: ApiUsageFilter): Promise<Result<ApiUsageSeriesPoint[]>>;
  getApiKeyDetails(apiKeyId: number, filter: Omit<ApiUsageFilter, "apiKeyId">): Promise<Result<ApiUsageSummary>>;
  getQuota(apiKeyId: number, scope?: ApiUsageScope): Promise<Result<ApiUsageQuota | null>>;
  setQuota(input: SetQuotaInput): Promise<Result<ApiUsageQuota>>;
  listAlerts(scope: ApiUsageScope, apiKeyId?: number, includeAcknowledged?: boolean): Promise<Result<ApiUsageAlert[]>>;
  acknowledgeAlert(id: number, scope: ApiUsageScope, actorId: number): Promise<Result<ApiUsageAlert | null>>;
  flushCompletedHour(now?: Date): Promise<Result<{ bucketStart: Date; buckets: number; alertsCreated: number }>>;
}

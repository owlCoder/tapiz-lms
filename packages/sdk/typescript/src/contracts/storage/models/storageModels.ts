/** DTOs of the API's file storage administration (`/storage-admin/*`). */

export type StorageUsageState = "ok" | "warning" | "exceeded";

export interface StorageUsageSummary {
  usedBytes: number;
  freeBytes: number;
  usedPct: number;
  state: StorageUsageState;
}

export interface StorageQuotaDto {
  scope: string;
  limitBytes: number;
  softThresholdPct: number;
  setBy: string;
  updatedAt: string;
  /** Sent with the list only. */
  usage?: StorageUsageSummary;
}

export interface SetStorageQuotaPayload {
  limitBytes: number;
  softThresholdPct?: number;
}

export interface StorageFileTypePolicyDto {
  /** `""` is the default rule; any other value is a scope prefix with its own. */
  scopePrefix: string;
  allowedExt: string[];
  allowedMime: string[];
  setBy: string;
  updatedAt: string;
}

export interface SetStorageFileTypePolicyPayload {
  allowedExt: string[];
  allowedMime: string[];
}

export interface StorageScopeTotal {
  scope: string;
  usedBytes: number;
  fileCount: number;
}

export interface StorageStatisticsDto {
  totalFiles: number;
  totalBytes: number;
  totalObjects: number;
  totalObjectBytes: number;
  dedupRatio: number;
  trend: { date: string; bytesAdded: number; filesAdded: number }[];
  topScopes: StorageScopeTotal[];
}

export interface StorageAuditLogEntry {
  id: number;
  ts: string;
  actor: string;
  action: string;
  scope: string | null;
  fileId: string | null;
  detail: Record<string, unknown>;
}

export interface StorageAuditQueryParams {
  scope?: string;
  actor?: string;
  action?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export interface StorageAuditPageResult {
  data: StorageAuditLogEntry[];
  nextCursor: string | null;
}

export interface StorageUsageMetric {
  /** What the limit is checked against: the larger of `own` and `account`. */
  used: number;
  limit: number;
  usedPct: number;
  /** Counted by the LMS for its own bucket. */
  own: number;
  /** Counted by Cloudflare for the whole account; `null` without its figures. */
  account: number | null;
}

export interface StorageProviderScopeBreakdownEntry extends StorageScopeTotal {
  pctOfProviderStorage: number | null;
}

/** Limits of the whole account; new uploads or downloads stop at `softThresholdPct` of each. */
export interface StorageBucketLimits {
  storageBytesLimit: number;
  classAOpsLimit: number;
  classBOpsLimit: number;
  softThresholdPct: number;
}

/** The bucket against the limits that keep it inside the free plan. */
export interface StorageUsageDto {
  period: string; // 'YYYY-MM'
  storage: StorageUsageMetric;
  classAOps: StorageUsageMetric;
  classBOps: StorageUsageMetric;
  softThresholdPct: number;
  /** The most the limits can be set to. */
  maximums: StorageBucketLimits;
  /** Cloudflare's own figures: whether they are set up, and when those in use were read. */
  account: { configured: boolean; readAt: string | null };
  breakdown: StorageProviderScopeBreakdownEntry[];
}

export interface StorageLimitsDto extends StorageBucketLimits {
  setBy: string;
  updatedAt: string;
}

export type SetStorageLimitsPayload = Partial<StorageBucketLimits>;

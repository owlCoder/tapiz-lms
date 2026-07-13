/**
 * Tapiz Storage v2 — Admin plane DTOs (`/api/admin/*`).
 *
 * Mirrors `planstorage.md` section 8 (REST API) and section 9 (SQL model) exactly.
 * Storage is a standalone service (own Neon Postgres DB) — these types are hand-written
 * here, not generated, since storage's OpenAPI doc (if any) is not wired into this
 * monorepo's `generate:sdk:ts` pipeline (see `packages/sdk/typescript/MAP.md`).
 */

// ---------------------------------------------------------------------------
// Quotas (`storage_usage` / `quotas` tables, section 9; usage shape section 4)
// ---------------------------------------------------------------------------

export type StorageUsageState = "ok" | "warning" | "exceeded";

/**
 * Section 4's usage shape, embedded per-row in `GET /api/admin/quotas` responses so the
 * admin table can render the Google-Drive-style indicator without a data-plane call — see
 * the `listQuotas` doc comment in `storageService.ts` for why this doesn't use the data-plane
 * `/api/v2/usage(/batch)` endpoints directly.
 */
export interface StorageUsageSummary {
  usedBytes: number;
  freeBytes: number | null;
  usedPct: number;
  state: StorageUsageState;
}

export interface StorageQuotaDto {
  scope: string;
  limitBytes: number | null;
  softThresholdPct: number;
  setBy: string;
  updatedAt: string;
  /** Present when the admin endpoint embeds current usage for this scope (list view). */
  usage?: StorageUsageSummary;
}

export interface SetStorageQuotaPayload {
  limitBytes: number;
  softThresholdPct?: number;
}

// ---------------------------------------------------------------------------
// File-type policies (`file_type_policies` table, section 3 + 9)
// ---------------------------------------------------------------------------

export interface StorageFileTypePolicyDto {
  /** `""`/`"global"` = the default policy; any other value is a scope prefix override. */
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

// ---------------------------------------------------------------------------
// Statistics (`GET /api/admin/statistics` — section 7/8: files, bytes, dedup ratio, trend, top scopes)
// ---------------------------------------------------------------------------

export interface StorageStatisticsTrendPoint {
  date: string;
  bytesAdded: number;
  filesAdded: number;
}

export interface StorageStatisticsTopScope {
  scope: string;
  usedBytes: number;
  fileCount: number;
}

export interface StorageStatisticsDto {
  totalFiles: number;
  totalBytes: number;
  totalObjects: number;
  dedupRatio: number;
  trend: StorageStatisticsTrendPoint[];
  topScopes: StorageStatisticsTopScope[];
}

// ---------------------------------------------------------------------------
// Audit log (`audit_log` table, section 9)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Lifecycle / retention policies (section 7 + 9)
// ---------------------------------------------------------------------------

export type StorageLifecycleRule =
  | { type: "expire_after_days"; days: number }
  | { type: "max_versions"; count: number }
  | { type: "purge_deleted"; afterDays: number };

export interface StorageLifecyclePolicyDto {
  id: string;
  scopePrefix: string;
  rule: StorageLifecycleRule;
  enabled: boolean;
  createdAt: string;
}

export interface SetStorageLifecyclePolicyPayload {
  scopePrefix: string;
  rule: StorageLifecycleRule;
  enabled?: boolean;
}

export interface StorageRetentionPolicyDto {
  id: string;
  scopePrefix: string;
  minRetainDays: number | null;
  legalHold: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface SetStorageRetentionPolicyPayload {
  scopePrefix: string;
  minRetainDays?: number;
  legalHold?: boolean;
  expiresAt?: string;
}

// ---------------------------------------------------------------------------
// Providers / migrations (section 5 + 9)
// ---------------------------------------------------------------------------

export interface StorageProviderDto {
  id: string;
  kind: string;
  endpoint: string | null;
  region: string | null;
  bucket: string | null;
  isDefault: boolean;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Provider usage guard — global caps (e.g. Cloudflare R2 free tier: 10 GB
// storage, 1M Class A ops/mo, 10M Class B ops/mo). Not part of the original
// planstorage.md section 8/9 — added so an account with no hard cap of its
// own (R2 free tier) doesn't silently run past its allotment. Tracks 3
// independent monthly counters per provider and blocks new operations once
// any one of them crosses `softThresholdPct` (default 90%) of its limit.
// ---------------------------------------------------------------------------

export interface StorageProviderUsageMetric {
  used: number;
  limit: number | null;
  usedPct: number | null;
}

export interface StorageProviderScopeBreakdownEntry {
  scope: string;
  usedBytes: number;
  fileCount: number;
  pctOfProviderStorage: number | null;
}

export interface StorageProviderUsageDto {
  providerId: string;
  period: string; // 'YYYY-MM'
  storage: { usedBytes: number; limitBytes: number | null; usedPct: number | null };
  classAOps: StorageProviderUsageMetric;
  classBOps: StorageProviderUsageMetric;
  softThresholdPct: number;
  /** Per-top-level-scope (e.g. per faculty) share of the provider's total storage. */
  breakdown: StorageProviderScopeBreakdownEntry[];
}

export interface StorageProviderLimitDto {
  providerId: string;
  storageBytesLimit: number | null;
  classAOpsLimit: number | null;
  classBOpsLimit: number | null;
  softThresholdPct: number;
  setBy: string;
  updatedAt: string;
}

export interface SetStorageProviderLimitPayload {
  storageBytesLimit?: number | null;
  classAOpsLimit?: number | null;
  classBOpsLimit?: number | null;
  /** Percent of each limit at which new operations are blocked. Default 90. */
  softThresholdPct?: number;
}

export interface StorageProviderQuotaReachedError {
  error: "PROVIDER_QUOTA_REACHED";
  providerId: string;
  limitKind: "storage" | "classAOps" | "classBOps";
  limitValue: number;
  usedValue: number;
}

export type StorageMigrationState = "queued" | "running" | "completed" | "failed";

export interface StorageMigrationDto {
  id: string;
  fromProviderId: string;
  toProviderId: string;
  state: StorageMigrationState;
  totalObjects: number | null;
  migratedObjects: number | null;
  createdAt: string;
  completedAt: string | null;
  lastError: string | null;
}

export interface CreateStorageMigrationPayload {
  fromProviderId: string;
  toProviderId: string;
}

// ---------------------------------------------------------------------------
// Error bodies (section 8 examples) — useful for callers narrowing `TapizApiError.details`
// ---------------------------------------------------------------------------

export interface StorageQuotaExceededError {
  error: "QUOTA_EXCEEDED";
  violatedScope: string;
  limitBytes: number;
  usedBytes: number;
  requestedBytes: number;
}

export interface StorageFileTypeRejectedError {
  error: "FILE_TYPE_NOT_ALLOWED";
  extension: string;
  decidedBy: string;
}

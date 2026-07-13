import storageApiClient from "../../client/storageApiClient";
import type {
  CreateStorageMigrationPayload,
  SetStorageFileTypePolicyPayload,
  SetStorageLifecyclePolicyPayload,
  SetStorageProviderLimitPayload,
  SetStorageQuotaPayload,
  SetStorageRetentionPolicyPayload,
  StorageAuditPageResult,
  StorageAuditQueryParams,
  StorageFileTypePolicyDto,
  StorageLifecyclePolicyDto,
  StorageMigrationDto,
  StorageProviderDto,
  StorageProviderLimitDto,
  StorageProviderUsageDto,
  StorageQuotaDto,
  StorageRetentionPolicyDto,
  StorageStatisticsDto,
} from "../../contracts/storage/models/storageModels";

/**
 * Admin-plane client for Tapiz Storage v2 (`tapiz-services/storage`, standalone Hono app).
 *
 * Per `planstorage.md` section 8, only `/api/admin/*` (LMS OAuth Bearer JWT, browser-callable,
 * requires `role=super_admin`) is exposed here. `/api/v2/*` — including `GET /api/v2/quota`,
 * `GET /api/v2/usage`, `GET /api/v2/usage/batch` (section 4) — is data plane: service-to-service
 * (LMS API -> storage, `x-api-secret`/service JWT) and is deliberately NOT exposed as a public
 * browser-facing SDK method. It's called server-side from `apps/api` (parallel to
 * `HttpFileStorageService.ts`) for the LMS usage indicator embedded in student/faculty-manager
 * screens (section 4) — out of scope here (admin-plane UI only).
 *
 * `listQuotas` expects the admin endpoint to embed a `usage` summary per scope (see
 * `StorageQuotaDto.usage` / `StorageUsageSummary`) so the admin table can render the
 * Google-Drive-style indicator ("8.2 GB / 20 GB · 41%") from a single admin-plane call —
 * this keeps the data-plane secret server-side only, never reaching the browser.
 *
 * Hand-written (not generated): storage is a separate service with its own OpenAPI surface,
 * not part of `apps/api`'s contract/OpenAPI pipeline.
 */
export const storageService = {
  // -- Quotas --------------------------------------------------------------
  listQuotas: (scopePrefix?: string) =>
    storageApiClient.get<StorageQuotaDto[]>("/api/admin/quotas", { params: { scopePrefix } })
      .then((r) => r.data),
  setQuota: (scope: string, payload: SetStorageQuotaPayload) =>
    storageApiClient.put<StorageQuotaDto>(`/api/admin/quotas/${encodeURIComponent(scope)}`, payload)
      .then((r) => r.data),
  removeQuota: (scope: string) =>
    storageApiClient.delete<void>(`/api/admin/quotas/${encodeURIComponent(scope)}`)
      .then(() => undefined),

  // -- File-type policies ----------------------------------------------------
  listFileTypePolicies: () =>
    storageApiClient.get<StorageFileTypePolicyDto[]>("/api/admin/file-types")
      .then((r) => r.data),
  setFileTypePolicy: (scope: string, payload: SetStorageFileTypePolicyPayload) =>
    storageApiClient.put<StorageFileTypePolicyDto>(`/api/admin/file-types/${encodeURIComponent(scope)}`, payload)
      .then((r) => r.data),
  removeFileTypePolicy: (scope: string) =>
    storageApiClient.delete<void>(`/api/admin/file-types/${encodeURIComponent(scope)}`)
      .then(() => undefined),

  // -- Statistics --------------------------------------------------------------
  getStatistics: () =>
    storageApiClient.get<StorageStatisticsDto>("/api/admin/statistics")
      .then((r) => r.data),

  // -- Audit log --------------------------------------------------------------
  getAudit: (params?: StorageAuditQueryParams) =>
    storageApiClient.get<StorageAuditPageResult>("/api/admin/audit", { params })
      .then((r) => r.data),

  // -- Lifecycle / retention policies --------------------------------------
  // Note: PUT upserts a single policy by `scopePrefix` (server assigns/returns the row);
  // there is no bulk-array endpoint — matches `planstorage.md` section 8's `GET/PUT` pair.
  listLifecyclePolicies: () =>
    storageApiClient.get<StorageLifecyclePolicyDto[]>("/api/admin/lifecycle-policies")
      .then((r) => r.data),
  setLifecyclePolicy: (payload: SetStorageLifecyclePolicyPayload) =>
    storageApiClient.put<StorageLifecyclePolicyDto>("/api/admin/lifecycle-policies", payload)
      .then((r) => r.data),
  listRetentionPolicies: () =>
    storageApiClient.get<StorageRetentionPolicyDto[]>("/api/admin/retention-policies")
      .then((r) => r.data),
  setRetentionPolicy: (payload: SetStorageRetentionPolicyPayload) =>
    storageApiClient.put<StorageRetentionPolicyDto>("/api/admin/retention-policies", payload)
      .then((r) => r.data),

  // -- Providers / migrations -------------------------------------------------
  // Note: no list-all-migrations endpoint exists server-side (section 8 only defines
  // POST /migrations and GET /migrations/:id) — track jobs by id returned from createMigration.
  listProviders: () =>
    storageApiClient.get<StorageProviderDto[]>("/api/admin/providers")
      .then((r) => r.data),
  getMigration: (id: string) =>
    storageApiClient.get<StorageMigrationDto>(`/api/admin/migrations/${encodeURIComponent(id)}`)
      .then((r) => r.data),
  createMigration: (payload: CreateStorageMigrationPayload) =>
    storageApiClient.post<StorageMigrationDto>("/api/admin/migrations", payload)
      .then((r) => r.data),

  // -- Provider usage guard (global free-tier-style caps, e.g. R2) ------------
  getProviderUsage: (providerId: string) =>
    storageApiClient.get<StorageProviderUsageDto>(`/api/admin/providers/${encodeURIComponent(providerId)}/usage`)
      .then((r) => r.data),
  setProviderLimit: (providerId: string, payload: SetStorageProviderLimitPayload) =>
    storageApiClient.put<StorageProviderLimitDto>(`/api/admin/providers/${encodeURIComponent(providerId)}/limit`, payload)
      .then((r) => r.data),
  listProviderLimits: () =>
    storageApiClient.get<StorageProviderLimitDto[]>("/api/admin/providers/limits")
      .then((r) => r.data),
};

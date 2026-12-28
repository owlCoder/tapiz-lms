import { storageAdminApi } from "../../client/storageAdminApi";
import type {
  SetStorageFileTypePolicyPayload,
  SetStorageLimitsPayload,
  SetStorageQuotaPayload,
  StorageAuditPageResult,
  StorageAuditQueryParams,
  StorageFileTypePolicyDto,
  StorageLimitsDto,
  StorageQuotaDto,
  StorageStatisticsDto,
  StorageUsageDto,
} from "../../contracts/storage/models/storageModels";

/** File storage rules and usage (`/storage-admin/*`), for super admins. */
export const storageService = {
  listQuotas: (scopePrefix?: string) =>
    storageAdminApi.storageAdminListQuotas(scopePrefix).then((r) => r.data as StorageQuotaDto[]),
  setQuota: (scope: string, payload: SetStorageQuotaPayload) =>
    storageAdminApi.storageAdminSetQuota({ scope, ...payload, softThresholdPct: payload.softThresholdPct ?? 80 }).then((r) => r.data as StorageQuotaDto),
  removeQuota: (scope: string) => storageAdminApi.storageAdminDeleteQuota(scope).then(() => undefined),

  listFileTypePolicies: () =>
    storageAdminApi.storageAdminListFileTypes().then((r) => r.data as StorageFileTypePolicyDto[]),
  setFileTypePolicy: (scope: string, payload: SetStorageFileTypePolicyPayload) =>
    storageAdminApi.storageAdminSetFileTypes({ scope, ...payload }).then((r) => r.data as StorageFileTypePolicyDto),
  removeFileTypePolicy: (scope: string) => storageAdminApi.storageAdminDeleteFileTypes(scope).then(() => undefined),

  getStatistics: () => storageAdminApi.storageAdminStatistics().then((r) => r.data as StorageStatisticsDto),

  getAudit: (params: StorageAuditQueryParams = {}) =>
    storageAdminApi
      .storageAdminAudit(params.scope, params.actor, params.action, params.from, params.to, params.cursor, params.limit)
      .then((r) => r.data as StorageAuditPageResult),

  /** What the bucket holds and this month's operations, against the limits. */
  getUsage: () => storageAdminApi.storageAdminUsage().then((r) => r.data as StorageUsageDto),
  setLimits: (payload: SetStorageLimitsPayload) =>
    storageAdminApi.storageAdminSetLimits(payload).then((r) => r.data as StorageLimitsDto),
};

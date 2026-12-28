import type {
  StorageAuditEntry, StorageAuditQuery, StorageBucketUsage, StorageFileTypePolicy, StorageLimits,
  StorageLimitsUpdate, StorageQuota, StorageQuotaWithUsage, StorageStatistics,
} from "../../dto/storage/storageDtos";
import type { SubjectStorageUsageDto } from "../../dto/subject/SubjectStorageUsageDto";
import type { Result } from "../../../shared/result";

/** Storage rules and usage. Works from the database alone, also while file storage is off. */
export interface IStorageAdminService {
  listQuotas(scopePrefix?: string): Promise<Result<StorageQuotaWithUsage[]>>;
  setQuota(scope: string, limitBytes: number, softThresholdPct: number, actor: string): Promise<Result<StorageQuota>>;
  deleteQuota(scope: string, actor: string): Promise<Result<void>>;
  listFileTypePolicies(): Promise<Result<StorageFileTypePolicy[]>>;
  setFileTypePolicy(scope: string, allowedExt: string[], allowedMime: string[], actor: string): Promise<Result<StorageFileTypePolicy>>;
  deleteFileTypePolicy(scope: string, actor: string): Promise<Result<void>>;
  statistics(): Promise<Result<StorageStatistics>>;
  searchAudit(query: StorageAuditQuery): Promise<Result<{ data: StorageAuditEntry[]; nextCursor: string | null }>>;
  bucketUsage(): Promise<Result<StorageBucketUsage>>;
  setLimits(update: StorageLimitsUpdate, actor: string): Promise<Result<StorageLimits>>;
  scopeUsage(scope: string): Promise<Result<SubjectStorageUsageDto>>;
}

import type { StorageFileTypePolicy, StorageLimits, StorageQuota } from "../../dto/storage/storageDtos";
import type { Result } from "../../../shared/result";

export interface IStorageRulesRepository {
  listQuotas(scopePrefix?: string): Promise<Result<StorageQuota[]>>;
  findQuotas(scopes: string[]): Promise<Result<StorageQuota[]>>;
  saveQuota(quota: Omit<StorageQuota, "updatedAt">): Promise<Result<StorageQuota>>;
  deleteQuota(scope: string): Promise<Result<void>>;

  listFileTypePolicies(): Promise<Result<StorageFileTypePolicy[]>>;
  findFileTypePolicies(scopePrefixes: string[]): Promise<Result<StorageFileTypePolicy[]>>;
  saveFileTypePolicy(policy: Omit<StorageFileTypePolicy, "updatedAt">): Promise<Result<StorageFileTypePolicy>>;
  deleteFileTypePolicy(scopePrefix: string): Promise<Result<void>>;

  /** `null` until an admin has changed a limit; the defaults apply then. */
  findLimits(): Promise<Result<StorageLimits | null>>;
  saveLimits(limits: Omit<StorageLimits, "updatedAt">): Promise<Result<StorageLimits>>;
}

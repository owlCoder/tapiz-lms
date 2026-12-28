import type { StorageAuditEntry, StorageAuditQuery, StorageScopeTotal } from "../../dto/storage/storageDtos";
import type { Result } from "../../../shared/result";

export type StorageOperationClass = "A" | "B";

export interface IStorageUsageRepository {
  /** Bytes of the files in `scope` and below it. */
  scopeBytes(scope: string): Promise<Result<number>>;
  /** Files and bytes per scope that holds at least one file. */
  totalsByScope(): Promise<Result<StorageScopeTotal[]>>;
  /** What the bucket holds: identical content is stored once. */
  objectTotals(): Promise<Result<{ objects: number; bytes: number }>>;
  uploadsPerDay(since: Date): Promise<Result<{ date: string; bytesAdded: number; filesAdded: number }[]>>;

  operations(period: string): Promise<Result<{ classAOps: number; classBOps: number }>>;
  recordOperation(period: string, operation: StorageOperationClass): Promise<Result<void>>;

  writeAudit(entry: { actor: string; action: string; scope?: string | null; fileId?: string | null; detail?: Record<string, unknown> }): Promise<Result<void>>;
  searchAudit(query: StorageAuditQuery): Promise<Result<{ data: StorageAuditEntry[]; nextCursor: string | null }>>;
}

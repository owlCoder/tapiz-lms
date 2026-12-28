import { asc, eq, inArray, like } from "drizzle-orm";
import type { Db } from "../../db/index";
import { storageFileTypePolicies, storageLimits, storageQuotas } from "../../db/schema";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import type { StorageFileTypePolicy, StorageLimits, StorageQuota } from "../../../Domain/dto/storage/storageDtos";
import type { IStorageRulesRepository } from "../../../Domain/repositories/storage/IStorageRulesRepository";
import { repoTry } from "../repoTry";
import { likePrefix } from "./storageQueries";

/** `storage_limits` holds one row. */
const LIMITS_ROW_ID = 1;

export class StorageRulesRepository implements IStorageRulesRepository {
  constructor(private readonly db: Db) {}

  listQuotas(scopePrefix?: string): Promise<Result<StorageQuota[]>> {
    return repoTry("StorageRulesRepository.listQuotas", MessageCode.INTERNAL_ERROR, () =>
      this.db.select().from(storageQuotas)
        .where(scopePrefix ? like(storageQuotas.scope, likePrefix(scopePrefix)) : undefined)
        .orderBy(asc(storageQuotas.scope)));
  }

  findQuotas(scopes: string[]): Promise<Result<StorageQuota[]>> {
    return repoTry("StorageRulesRepository.findQuotas", MessageCode.INTERNAL_ERROR, async () =>
      scopes.length ? this.db.select().from(storageQuotas).where(inArray(storageQuotas.scope, scopes)) : []);
  }

  saveQuota(quota: Omit<StorageQuota, "updatedAt">): Promise<Result<StorageQuota>> {
    return repoTry("StorageRulesRepository.saveQuota", MessageCode.INTERNAL_ERROR, async () => {
      const values = { ...quota, updatedAt: new Date() };
      await this.db.insert(storageQuotas).values(values).onDuplicateKeyUpdate({ set: values });
      return values;
    });
  }

  deleteQuota(scope: string): Promise<Result<void>> {
    return repoTry("StorageRulesRepository.deleteQuota", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(storageQuotas).where(eq(storageQuotas.scope, scope));
    });
  }

  listFileTypePolicies(): Promise<Result<StorageFileTypePolicy[]>> {
    return repoTry("StorageRulesRepository.listFileTypePolicies", MessageCode.INTERNAL_ERROR, () =>
      this.db.select().from(storageFileTypePolicies).orderBy(asc(storageFileTypePolicies.scopePrefix)));
  }

  findFileTypePolicies(scopePrefixes: string[]): Promise<Result<StorageFileTypePolicy[]>> {
    return repoTry("StorageRulesRepository.findFileTypePolicies", MessageCode.INTERNAL_ERROR, () =>
      this.db.select().from(storageFileTypePolicies).where(inArray(storageFileTypePolicies.scopePrefix, scopePrefixes)));
  }

  saveFileTypePolicy(policy: Omit<StorageFileTypePolicy, "updatedAt">): Promise<Result<StorageFileTypePolicy>> {
    return repoTry("StorageRulesRepository.saveFileTypePolicy", MessageCode.INTERNAL_ERROR, async () => {
      const values = { ...policy, updatedAt: new Date() };
      await this.db.insert(storageFileTypePolicies).values(values).onDuplicateKeyUpdate({ set: values });
      return values;
    });
  }

  deleteFileTypePolicy(scopePrefix: string): Promise<Result<void>> {
    return repoTry("StorageRulesRepository.deleteFileTypePolicy", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(storageFileTypePolicies).where(eq(storageFileTypePolicies.scopePrefix, scopePrefix));
    });
  }

  findLimits(): Promise<Result<StorageLimits | null>> {
    return repoTry("StorageRulesRepository.findLimits", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(storageLimits).where(eq(storageLimits.id, LIMITS_ROW_ID)).limit(1);
      if (!row) return null;
      const { id: _id, ...limits } = row;
      return limits;
    });
  }

  saveLimits(limits: Omit<StorageLimits, "updatedAt">): Promise<Result<StorageLimits>> {
    return repoTry("StorageRulesRepository.saveLimits", MessageCode.INTERNAL_ERROR, async () => {
      const values = { ...limits, updatedAt: new Date() };
      await this.db.insert(storageLimits).values({ id: LIMITS_ROW_ID, ...values }).onDuplicateKeyUpdate({ set: values });
      return values;
    });
  }
}

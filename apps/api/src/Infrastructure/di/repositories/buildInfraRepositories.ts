import type { Db } from "../../db/index";
import type { IRetentionRepository } from "../../../Domain/repositories/maintenance/IRetentionRepository";
import { StorageQuotaAlertRepository } from "../../repositories/storage/StorageQuotaAlertRepository";
import { StorageFileRepository } from "../../repositories/storage/StorageFileRepository";
import { StorageRulesRepository } from "../../repositories/storage/StorageRulesRepository";
import { StorageUsageRepository } from "../../repositories/storage/StorageUsageRepository";
import type { IStorageFileRepository } from "../../../Domain/repositories/storage/IStorageFileRepository";
import type { IStorageRulesRepository } from "../../../Domain/repositories/storage/IStorageRulesRepository";
import type { IStorageUsageRepository } from "../../../Domain/repositories/storage/IStorageUsageRepository";
import { RetentionRepository } from "../../repositories/maintenance/RetentionRepository";
import { DigestRepository } from "../../repositories/digest/DigestRepository";
import type { IDigestRepository } from "../../../Domain/repositories/digest/IDigestRepository";

export interface InfraRepositories {
  storageQuotaAlertRepo: StorageQuotaAlertRepository;
  storageFileRepo: IStorageFileRepository;
  storageRulesRepo: IStorageRulesRepository;
  storageUsageRepo: IStorageUsageRepository;
  retentionRepo: IRetentionRepository;
  digestRepo: IDigestRepository;
}

/** Storage / retention / digest repositories — mirrors buildInfraServices.ts's grouping. */
export function buildInfraRepositories(repoDb: (name: string) => Db): InfraRepositories {
  return {
    storageQuotaAlertRepo: new StorageQuotaAlertRepository(repoDb("StorageQuotaAlertRepository")),
    storageFileRepo: new StorageFileRepository(repoDb("StorageFileRepository")),
    storageRulesRepo: new StorageRulesRepository(repoDb("StorageRulesRepository")),
    storageUsageRepo: new StorageUsageRepository(repoDb("StorageUsageRepository")),
    retentionRepo: new RetentionRepository(repoDb("RetentionRepository")),
    digestRepo: new DigestRepository(repoDb("DigestRepository")),
  };
}

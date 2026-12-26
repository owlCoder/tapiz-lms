import type { Db } from "../../db/index";
import type { IRetentionRepository } from "../../../Domain/repositories/maintenance/IRetentionRepository";
import { StorageQuotaAlertRepository } from "../../repositories/storage/StorageQuotaAlertRepository";
import { RetentionRepository } from "../../repositories/maintenance/RetentionRepository";
import { DigestRepository } from "../../repositories/digest/DigestRepository";
import type { IDigestRepository } from "../../../Domain/repositories/digest/IDigestRepository";

export interface InfraRepositories {
  storageQuotaAlertRepo: StorageQuotaAlertRepository;
  retentionRepo: IRetentionRepository;
  digestRepo: IDigestRepository;
}

/** Storage-admin / retention / digest repositories — mirrors buildInfraServices.ts's grouping. */
export function buildInfraRepositories(repoDb: (name: string) => Db): InfraRepositories {
  return {
    storageQuotaAlertRepo: new StorageQuotaAlertRepository(repoDb("StorageQuotaAlertRepository")),
    retentionRepo: new RetentionRepository(repoDb("RetentionRepository")),
    digestRepo: new DigestRepository(repoDb("DigestRepository")),
  };
}

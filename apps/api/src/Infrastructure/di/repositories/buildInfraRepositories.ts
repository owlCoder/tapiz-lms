import type { Db } from "../../db/index";
import type { IRetentionRepository } from "../../../Domain/repositories/maintenance/IRetentionRepository";
import { LicenseRepository } from "../../repositories/license/LicenseRepository";
import { StorageQuotaAlertRepository } from "../../repositories/storage/StorageQuotaAlertRepository";
import { PlanDefinitionRepository } from "../../repositories/plan/PlanDefinitionRepository";
import { InvoiceRepository } from "../../repositories/billing/InvoiceRepository";
import { UsageSnapshotRepository } from "../../repositories/billing/UsageSnapshotRepository";
import { RetentionRepository } from "../../repositories/maintenance/RetentionRepository";
import { DigestRepository } from "../../repositories/digest/DigestRepository";
import type { IDigestRepository } from "../../../Domain/repositories/digest/IDigestRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";

export interface InfraRepositories {
  licenseRepo: LicenseRepository;
  storageQuotaAlertRepo: StorageQuotaAlertRepository;
  planDefinitionRepo: PlanDefinitionRepository;
  invoiceRepo: InvoiceRepository;
  usageSnapshotRepo: UsageSnapshotRepository;
  retentionRepo: IRetentionRepository;
  digestRepo: IDigestRepository;
}

/** License / billing / storage-admin / retention / digest repositories — mirrors buildInfraServices.ts's grouping. */
export function buildInfraRepositories(repoDb: (name: string) => Db, logger: ILogger): InfraRepositories {
  return {
    licenseRepo: new LicenseRepository(repoDb("LicenseRepository"), logger),
    storageQuotaAlertRepo: new StorageQuotaAlertRepository(repoDb("StorageQuotaAlertRepository")),
    planDefinitionRepo: new PlanDefinitionRepository(repoDb("PlanDefinitionRepository"), logger),
    invoiceRepo: new InvoiceRepository(repoDb("InvoiceRepository"), logger),
    usageSnapshotRepo: new UsageSnapshotRepository(repoDb("UsageSnapshotRepository")),
    retentionRepo: new RetentionRepository(repoDb("RetentionRepository")),
    digestRepo: new DigestRepository(repoDb("DigestRepository")),
  };
}

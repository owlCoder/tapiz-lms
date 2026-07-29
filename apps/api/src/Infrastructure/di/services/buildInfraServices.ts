import type { AppRepositories } from "../repositories";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { IStorageSettingsService } from "../../../Domain/services/storageSettings/IStorageSettingsService";
import type { IRetentionService } from "../../../Domain/services/maintenance/IRetentionService";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import { LicenseService } from "../../../Application/services/license/LicenseService";
import { LicenseMailClient } from "../../../Application/services/license/LicenseMailClient";
import { StorageSettingsService } from "../../../Application/services/storageSettings/StorageSettingsService";
import { RetentionService } from "../../../Application/services/maintenance/RetentionService";
import { StorageQuotaAlertService } from "../../../Application/services/storage/StorageQuotaAlertService";
import { StorageQuotaAlertMailClient } from "../../../Application/services/storage/StorageQuotaAlertMailClient";
import { WeeklyDigestService } from "../../../Application/services/report/WeeklyDigestService";
import { HttpStorageAdminClient } from "../../storage/HttpStorageAdminClient";
import { buildBillingServices } from "./buildBillingServices";
import type { InvoiceDunningService } from "../../../Application/services/billing/InvoiceDunningService";

export interface InfraServices {
  licenseService: ILicenseService;
  invoiceService: IInvoiceService;
  invoiceDunningService: InvoiceDunningService;
  storageSettingsService: IStorageSettingsService;
  storageQuotaAlertService: StorageQuotaAlertService;
  retentionService: IRetentionService;
  weeklyDigestService: WeeklyDigestService;
}

/**
 * License / billing / storage-admin / retention / weekly-digest — grouped here because they all
 * share the same `HttpStorageAdminClient` and env-driven mail clients, not because they're one
 * product domain. Kept out of the top-level `buildServices` catch-all per CLAUDE.md's DI rule
 * ("add new repositories/services to the matching build*.ts module"). `planDefinitionService`
 * itself is built separately in `buildServices` (needed earlier by `buildSubjectServices`) and
 * is not part of this group — `LicenseService` depends on the repository directly, not the service.
 */
export function buildInfraServices(
  r: AppRepositories,
  logger: ILogger,
  auditService: IAuditService,
  reportService: IReportBaseService,
  emailService: IEmailService,
): InfraServices {
  const licenseMailClient = new LicenseMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageAdminClient = new HttpStorageAdminClient({ baseUrl: process.env.STORAGE_SERVICE_URL ?? "" });
  const licenseService = new LicenseService(
    r.licenseRepo,
    r.facultyRepo,
    r.universityRepo,
    r.planDefinitionRepo,
    storageAdminClient,
    logger,
    r.invoiceRepo,
    licenseMailClient,
    auditService,
  );

  const { invoiceService, invoiceDunningService } = buildBillingServices(r, logger, licenseService, auditService);

  const storageSettingsService = new StorageSettingsService(r.facultyRepo, r.universityRepo, storageAdminClient, logger);
  const retentionService = new RetentionService(r.retentionRepo, logger);

  const storageQuotaAlertMailClient = new StorageQuotaAlertMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageQuotaAlertService = new StorageQuotaAlertService(
    storageAdminClient,
    r.storageQuotaAlertRepo,
    r.facultyRepo,
    r.facultyManagerRepo,
    logger,
    storageQuotaAlertMailClient,
  );

  const weeklyDigestService = new WeeklyDigestService(r.assistantRepo, reportService, emailService, logger);

  return {
    licenseService,
    invoiceService,
    invoiceDunningService,
    storageSettingsService,
    storageQuotaAlertService,
    retentionService,
    weeklyDigestService,
  };
}

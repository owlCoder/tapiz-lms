import type { AppRepositories } from "../repositories";
import { PUBLIC_CLIENT_URL } from "../../../shared/config";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import type { IEmailService } from "../../../Domain/ports/IEmailService";
import type { IStorageSettingsService } from "../../../Domain/services/storageSettings/IStorageSettingsService";
import type { IRetentionService } from "../../../Domain/services/maintenance/IRetentionService";
import { StorageSettingsService } from "../../../Application/services/storageSettings/StorageSettingsService";
import { RetentionService } from "../../../Application/services/maintenance/RetentionService";
import { StorageQuotaAlertService } from "../../../Application/services/storage/StorageQuotaAlertService";
import { StorageQuotaAlertMailClient } from "../../../Application/services/storage/StorageQuotaAlertMailClient";
import { WeeklyDigestService } from "../../../Application/services/report/WeeklyDigestService";
import { DigestService } from "../../../Application/services/report/DigestService";
import { HttpStorageAdminClient } from "../../storage/HttpStorageAdminClient";
import type { Db } from "../../db/index";
import { createIntegrationHealthService } from "../../health/createIntegrationHealthService";
import type { IntegrationHealthService } from "../../../Application/services/system/IntegrationHealthService";
import { isFileStorageEnabled } from "../../../shared/fileStorage";

export interface InfraServices {
  storageSettingsService: IStorageSettingsService;
  storageQuotaAlertService: StorageQuotaAlertService;
  retentionService: IRetentionService;
  weeklyDigestService: WeeklyDigestService;
  digestService: DigestService;
  integrationHealthService: IntegrationHealthService;
}

/**
 * Storage-admin, retention and digest services, grouped because they share the same
 * `HttpStorageAdminClient` and env-driven mail clients.
 */
export function buildInfraServices(
  r: AppRepositories,
  logger: ILogger,
  reportService: IReportBaseService,
  emailService: IEmailService,
  db: Db,
): InfraServices {
  const storageAdminClient = new HttpStorageAdminClient({
    baseUrl: process.env.STORAGE_SERVICE_URL ?? "",
    disabled: !isFileStorageEnabled(),
  });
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

  // #71: cadence-aware successor to weeklyDigestService, covering assistants and students. The
  // in-mail opt-out link points at the app root rather than a deep settings URL: the settings route
  // is nested under a role segment (`/:role/settings`), and the role is not known at DI time. The
  // app resolves the signed-in user's own landing screen, so the link works for both audiences and
  // cannot rot if the role prefixes change. `CLIENT_URL`'s first origin is the same source the
  // password-reset link already uses.
  const digestPreferencesUrl = PUBLIC_CLIENT_URL || null;
  const digestService = new DigestService(
    r.digestRepo,
    reportService,
    emailService,
    logger,
    digestPreferencesUrl,
  );
  const integrationHealthService = createIntegrationHealthService(db);

  return {
    storageSettingsService,
    storageQuotaAlertService,
    retentionService,
    weeklyDigestService,
    digestService,
    integrationHealthService,
  };
}

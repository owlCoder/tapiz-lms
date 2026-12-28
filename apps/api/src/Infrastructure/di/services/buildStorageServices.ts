import { FileStorageService } from "../../../Application/services/storage/FileStorageService";
import { StorageAdminService } from "../../../Application/services/storage/StorageAdminService";
import type { IObjectStore } from "../../../Domain/ports/IObjectStore";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { S3ObjectStore } from "../../storage/S3ObjectStore";
import { CloudflareR2Usage } from "../../storage/CloudflareR2Usage";
import { accountAnalyticsConfig, isFileStorageEnabled, objectStoreConfig } from "../../../shared/fileStorage";
import type { AppRepositories } from "../repositories";

export function buildStorageServices(r: AppRepositories, logger: ILogger) {
  const config = objectStoreConfig();
  const objectStore: IObjectStore | null = isFileStorageEnabled() && config ? new S3ObjectStore(config) : null;
  const analytics = accountAnalyticsConfig();
  const accountUsage = analytics ? new CloudflareR2Usage(analytics.accountId, analytics.token, logger) : null;
  return {
    objectStore,
    fileStorage: new FileStorageService(
      r.storageFileRepo, r.storageRulesRepo, r.storageUsageRepo, objectStore, logger, accountUsage,
    ),
    storageAdminService: new StorageAdminService(r.storageRulesRepo, r.storageUsageRepo, accountUsage),
  };
}

import { storageSettingsApi } from "../../client/storageSettingsApi";

export interface StorageSettingsStatus {
  byosStorageEnabled: boolean;
  byosStorageProviderId: string | null;
}

export interface EnableByosStoragePayload {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  migrateExisting?: boolean;
}

/**
 * Institution plan only (`byos_storage` feature key — see apps/api's
 * Domain/plan/planCatalog.ts). Lets a Campus/Institution admin opt their
 * faculty/university into Bring Your Own Storage: new file uploads go to
 * their own S3-compatible bucket instead of the shared Tapiz provider.
 */
export const storageSettingsService = {
  current: () => storageSettingsApi.storageSettingsCurrent().then((r) => r.data as StorageSettingsStatus),
  enableByos: (payload: EnableByosStoragePayload) =>
    storageSettingsApi
      .storageSettingsEnableByos({ ...payload, migrateExisting: payload.migrateExisting ?? false })
      .then((r) => r.data as StorageSettingsStatus),
  disableByos: () => storageSettingsApi.storageSettingsDisableByos().then((r) => r.data as StorageSettingsStatus),
};


export interface EnableByosStorageDto {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  migrateExisting?: boolean;
}

export interface StorageSettingsStatusDto {
  byosStorageEnabled: boolean;
  byosStorageProviderId: string | null;
}

/**
 * File storage (R2, behind the storage service) is on only with `FILE_STORAGE_ENABLED=true`.
 * Anything else is off: the API answers 503 `FILE_STORAGE_UNAVAILABLE`, never calls the storage
 * service and never changes the records that point at stored files.
 */
export function isFileStorageEnabled(): boolean {
  return process.env.FILE_STORAGE_ENABLED === "true";
}

/** Errors thrown by `IFileStorageProvider`. */

/** A storage call that got past the checks in the services while storage is switched off. */
export class FileStorageDisabledError extends Error {
  constructor() {
    super("File storage is switched off");
    this.name = "FileStorageDisabledError";
  }
}

/**
 * The LMS still has a record for a file that storage does not know. Callers turn it into
 * `MessageCode.FILE_NOT_FOUND` and keep the record.
 */
export class StorageFileNotFoundError extends Error {
  constructor(fileId: string) {
    super(`Storage file not found: ${fileId}`);
    this.name = "StorageFileNotFoundError";
  }
}

/**
 * A request refused by a storage rule: the file type, the quota of a scope, or a limit of the whole
 * bucket (`bucket_limit` for storing, `read_limit` for reading).
 */
export class StorageRefusedError extends Error {
  constructor(
    public readonly reason: "file_type" | "scope_quota" | "bucket_limit" | "read_limit",
    detail: string,
  ) {
    super(`Storage refused the request (${reason}): ${detail}`);
    this.name = "StorageRefusedError";
  }
}

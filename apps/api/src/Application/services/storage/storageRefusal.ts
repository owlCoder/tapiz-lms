import { StorageRefusedError } from "../../../Domain/ports/fileStorageErrors";
import { MessageCode } from "../../../shared/errorCode";

const CODE_BY_REASON = {
  file_type: MessageCode.INVALID_FILE_TYPE,
  scope_quota: MessageCode.STORAGE_QUOTA_EXCEEDED,
  bucket_limit: MessageCode.STORAGE_LIMIT_REACHED,
  read_limit: MessageCode.STORAGE_DOWNLOAD_LIMIT_REACHED,
} as const;

/** The code a caller shows for a refused storage request, or `null` for any other failure. */
export function refusalCode(error: unknown): (typeof CODE_BY_REASON)[keyof typeof CODE_BY_REASON] | null {
  return error instanceof StorageRefusedError ? CODE_BY_REASON[error.reason] : null;
}

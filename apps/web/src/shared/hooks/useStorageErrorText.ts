import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { getApiErrorCode } from "./useApiError";

/** Refusals that say something about file storage; every other failure keeps the screen's own text. */
const STORAGE_ERROR_CODES = new Set([
  "FILE_STORAGE_UNAVAILABLE",
  "STORAGE_LIMIT_REACHED",
  "STORAGE_DOWNLOAD_LIMIT_REACHED",
  "STORAGE_QUOTA_EXCEEDED",
  "INVALID_FILE_TYPE",
]);

/** A refused download answers with JSON inside the `Blob` the request asked for. */
async function errorCodeOf(error: unknown): Promise<string | undefined> {
  const details = (error as { details?: unknown } | null)?.details;
  if (!(details instanceof Blob)) return getApiErrorCode(error);
  try {
    return (JSON.parse(await details.text()) as { code?: string }).code;
  } catch {
    return undefined;
  }
}

/** Text for a failed upload or download: what storage refused, or `fallback`. */
export function useStorageErrorText() {
  const { t } = useTranslation("common");
  return useCallback(
    async (error: unknown, fallback: string): Promise<string> => {
      const code = await errorCodeOf(error);
      return code && STORAGE_ERROR_CODES.has(code) ? t(`errors.${code}`) : fallback;
    },
    [t],
  );
}

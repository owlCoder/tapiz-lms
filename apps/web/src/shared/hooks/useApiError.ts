import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";

/**
 * Shape of an axios-style error carrying a Tapiz API error body (plan 07).
 * Kept structural (not importing AxiosError) so any thrown value can be passed.
 */
interface ApiErrorLike {
  response?: { status?: number; data?: ApiErrorBody };
}

/**
 * `apiClient.ts` wraps every rejected request in `TapizApiError` (see
 * `packages/sdk/typescript/src/errors/TapizApiError.ts`), which flattens the response body
 * onto `.code`/`.message`/`.details` directly instead of `.response.data` — so this shape must
 * be checked first, falling back to the raw axios `.response.data` shape for any caller that
 * still throws a plain axios error.
 */
interface TapizApiErrorLike {
  code?: string;
  message?: string;
  details?: unknown;
}

function readBody(error: unknown): ApiErrorBody | undefined {
  if (error && typeof error === "object") {
    const details = (error as TapizApiErrorLike).details;
    if (details && typeof details === "object" && "code" in details) return details as ApiErrorBody;

    const code = (error as TapizApiErrorLike).code;
    if (typeof code === "string") {
      return { code, message: (error as TapizApiErrorLike).message } as ApiErrorBody;
    }

    if ("response" in error) {
      const data = (error as ApiErrorLike).response?.data;
      if (data && typeof data === "object") return data;
    }
  }
  return undefined;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object" || !("response" in error)) return undefined;
  return (error as ApiErrorLike).response?.status;
}

export function getApiErrorCode(error: unknown): string | undefined {
  return readBody(error)?.code;
}

/**
 * Maps a Tapiz API error to localized text (plan 07 error i18n).
 *
 * Resolution order:
 *  1. `code` present → `t('errors.<CODE>', params)` from the shared `errors.*` block.
 *  2. else legacy `message` (Serbian prose from un-migrated endpoints).
 *  3. else the provided `fallback` (or a generic translated error).
 */
export function useApiError() {
  const { t } = useTranslation("common");

  const resolveApiError = useCallback(
    (error: unknown, fallback?: string): string => {
      const body = readBody(error);
      const generic = fallback ?? t("common.error");
      if (body?.code) {
        // Never fall through to the raw code: an unmapped one would render a SCREAMING_SNAKE
        // identifier (e.g. `SHEET_ROW_ID_REQUIRED`) as if it were a message to the user.
        return t(`errors.${body.code}`, { ...body.params, defaultValue: body.message ?? generic });
      }
      if (body?.message) return body.message;
      return generic;
    },
    [t],
  );

  return { resolveApiError };
}

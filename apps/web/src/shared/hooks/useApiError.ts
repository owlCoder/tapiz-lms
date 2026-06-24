import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";

/**
 * Shape of an axios-style error carrying a Tapiz API error body (plan 07).
 * Kept structural (not importing AxiosError) so any thrown value can be passed.
 */
interface ApiErrorLike {
  response?: { data?: ApiErrorBody };
}

function readBody(error: unknown): ApiErrorBody | undefined {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as ApiErrorLike).response?.data;
    if (data && typeof data === "object") return data;
  }
  return undefined;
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
      if (body?.code) {
        return t(`errors.${body.code}`, { ...body.params, defaultValue: body.message ?? body.code });
      }
      if (body?.message) return body.message;
      return fallback ?? t("common.error");
    },
    [t],
  );

  return { resolveApiError };
}

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ApiSuccessBody } from "@tapizlabs/sdk/contracts";

/**
 * Maps a Tapiz API success response to localized text (mirror of useApiError).
 *
 * Migrated endpoints return `{ code, params?, message }`; the UI resolves the
 * localized string from the `success.<CODE>` i18n block. Bulk operations that
 * carry a `duplicates` param get a `_withDuplicates` variant when duplicates > 0.
 *
 * Resolution order:
 *  1. `code` present → `t('success.<CODE>', params)` (with `_withDuplicates` variant).
 *  2. else legacy `message` (Serbian prose from un-migrated endpoints).
 *  3. else the provided `fallback`.
 */
export function useApiSuccess() {
  const { t } = useTranslation("common");

  const resolveApiSuccess = useCallback(
    (body: ApiSuccessBody | undefined, fallback?: string): string => {
      if (body?.code) {
        const params = body.params ?? {};
        const hasDuplicates = typeof params.duplicates === "number" && params.duplicates > 0;
        const key = hasDuplicates ? `success.${body.code}_withDuplicates` : `success.${body.code}`;
        return t(key, { ...params, defaultValue: body.message ?? body.code }) as string;
      }
      if (body?.message) return body.message;
      return fallback ?? t("common.success", { defaultValue: "" });
    },
    [t],
  );

  return { resolveApiSuccess };
}

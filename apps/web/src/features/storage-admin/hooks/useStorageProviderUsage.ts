import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { storageService } from "@tapizlabs/sdk/storage";
import type { SetStorageProviderLimitPayload } from "@tapizlabs/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";

const QUERY_KEY = (providerId: string) => ["storage-admin", "provider-usage", providerId] as const;

/**
 * Global per-provider usage guard (e.g. Cloudflare R2 free tier: 10 GB storage,
 * 1M Class A ops/mo, 10M Class B ops/mo) - distinct from the per-scope `quotas`
 * screen, which caps individual faculty/subject/user trees, not the provider
 * account as a whole.
 */
export function useStorageProviderUsage(providerId: string) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation("storageAdmin");

  const usage = useQuery({
    queryKey: QUERY_KEY(providerId),
    queryFn: () => storageService.getProviderUsage(providerId),
    enabled: Boolean(providerId),
    refetchInterval: 60 * 1000,
  });

  const setLimit = useMutation({
    mutationFn: (payload: SetStorageProviderLimitPayload) => storageService.setProviderLimit(providerId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY(providerId) });
      showToast(t("provider.toastSaved"), true);
    },
    onError: () => showToast(t("provider.toastSaveError"), false),
  });

  return { usage, setLimit };
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { storageService } from "@tapizlabs/sdk/storage";
import type { SetStorageQuotaPayload } from "@tapizlabs/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";

const QUERY_KEY = (scopePrefix: string) => ["storage-admin", "quotas", scopePrefix] as const;

export function useStorageQuotas(scopePrefix = "") {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation("storageAdmin");
  const queryKey = QUERY_KEY(scopePrefix);

  const quotas = useQuery({
    queryKey,
    queryFn: () => storageService.listQuotas(scopePrefix || undefined),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["storage-admin", "quotas"] });

  const setQuota = useMutation({
    mutationFn: ({ scope, payload }: { scope: string; payload: SetStorageQuotaPayload }) =>
      storageService.setQuota(scope, payload),
    onSuccess: () => {
      invalidate();
      showToast(t("quotas.toastSaved"), true);
    },
    onError: () => showToast(t("quotas.toastSaveError"), false),
  });

  const removeQuota = useMutation({
    mutationFn: (scope: string) => storageService.removeQuota(scope),
    onSuccess: () => {
      invalidate();
      showToast(t("quotas.toastRemoved"), true);
    },
    onError: () => showToast(t("quotas.toastRemoveError"), false),
  });

  return { quotas, setQuota, removeQuota };
}

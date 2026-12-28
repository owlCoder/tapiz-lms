import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { storageService } from "@stative/sdk/storage";
import type { SetStorageLimitsPayload } from "@stative/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";

const QUERY_KEY = ["storage-admin", "usage"];

/**
 * The bucket as a whole against the free plan (10 GB stored, 1M class A and 10M class B
 * operations a month), unlike the quotas, which cap one faculty or subject.
 */
export function useStorageUsage() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation("storageAdmin");

  const usage = useQuery({
    queryKey: QUERY_KEY,
    queryFn: storageService.getUsage,
    refetchInterval: 60 * 1000,
  });

  const setLimits = useMutation({
    mutationFn: (payload: SetStorageLimitsPayload) => storageService.setLimits(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY });
      showToast(t("provider.toastSaved"), true);
    },
    onError: () => showToast(t("provider.toastSaveError"), false),
  });

  return { usage, setLimits };
}

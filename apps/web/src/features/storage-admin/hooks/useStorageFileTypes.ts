import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { storageService } from "@tapizlabs/sdk/storage";
import type { SetStorageFileTypePolicyPayload } from "@tapizlabs/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";

const QUERY_KEY = ["storage-admin", "file-types"];

export function useStorageFileTypes() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation("storageAdmin");

  const policies = useQuery({
    queryKey: QUERY_KEY,
    queryFn: storageService.listFileTypePolicies,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: QUERY_KEY });

  const setPolicy = useMutation({
    mutationFn: ({ scope, payload }: { scope: string; payload: SetStorageFileTypePolicyPayload }) =>
      storageService.setFileTypePolicy(scope, payload),
    onSuccess: () => {
      invalidate();
      showToast(t("fileTypes.toastSaved"), true);
    },
    onError: () => showToast(t("fileTypes.toastSaveError"), false),
  });

  const removePolicy = useMutation({
    mutationFn: (scope: string) => storageService.removeFileTypePolicy(scope),
    onSuccess: () => {
      invalidate();
      showToast(t("fileTypes.toastRemoved"), true);
    },
    onError: () => showToast(t("fileTypes.toastRemoveError"), false),
  });

  return { policies, setPolicy, removePolicy };
}

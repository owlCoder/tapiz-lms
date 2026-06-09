// React Query hooks for forms, responses, and sharing.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formService } from "@tapizlabs/sdk/resources/forms/formService";
import { qk } from "../../../shared/queryKeys";
import type { FormSharePermission } from "../models/Form";

export function useForms() {
  return useQuery({
    queryKey: qk.forms(),
    queryFn: () => formService.list().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useFormShares(formId: number | null) {
  return useQuery({
    queryKey: qk.formShares(formId ?? 0),
    queryFn: () => formService.listShares(formId!).then((r) => r.data),
    enabled: formId != null,
    staleTime: 60 * 1000,
  });
}

export function useShareForm(formId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assistantId, permission }: { assistantId: number; permission: FormSharePermission }) =>
      formService.share(formId, assistantId, permission).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.formShares(formId) });
      qc.invalidateQueries({ queryKey: qk.forms() });
    },
  });
}

export function useUnshareForm(formId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assistantId: number) => formService.unshare(formId, assistantId).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.formShares(formId) });
      qc.invalidateQueries({ queryKey: qk.forms() });
    },
  });
}

// Container hook orchestrating the student roster import preview + commit mutations.
import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useNamespace } from "../../../i18n/useNamespace";
import { useToast } from "../../../shared/hooks/useToast";
import { adminService } from "@tapizlabs/sdk/admin";

type ApiError = AxiosError<{ message?: string }>;

export function useStudentImport() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("admin");

  const resolveError = useCallback(
    (error: unknown) => {
      const ax = error as ApiError;
      // The API returns a specific message for header/size problems; it is the more useful text.
      return ax.response?.data?.message ?? t("fm.students.import.errors.generic");
    },
    [t],
  );

  const previewMutation = useMutation({
    mutationFn: (csv: string) => adminService.previewStudentImport(csv),
    onError: (error) => showToast(resolveError(error), false),
  });

  const commitMutation = useMutation({
    mutationFn: (csv: string) => adminService.commitStudentImport(csv),
    onSuccess: (result) => {
      showToast(t("fm.students.import.toasts.committed", { count: result.created }), true);
      void qc.invalidateQueries({ queryKey: ["fm", "students"] });
    },
    onError: (error) => showToast(resolveError(error), false),
  });

  const reset = useCallback(() => {
    previewMutation.reset();
    commitMutation.reset();
  }, [previewMutation, commitMutation]);

  return {
    preview: previewMutation.mutate,
    previewResult: previewMutation.data,
    isPreviewing: previewMutation.isPending,
    commit: commitMutation.mutate,
    commitResult: commitMutation.data,
    isCommitting: commitMutation.isPending,
    reset,
  };
}

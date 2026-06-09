// Container hook orchestrating the bulk grade import preview + commit mutations.
import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useNamespace } from "../../../i18n/useNamespace";
import { useToast } from "../../../shared/hooks/useToast";
import { qk } from "../../../shared/queryKeys";
import { bulkGradeImportService } from "@tapizlabs/sdk/resources/grades/bulkGradeImportService";
import { selectCommitRows } from "../models/bulkGradeImport.helpers";
import type {
  BulkGradeImportCommitRequest,
  BulkGradeImportPreviewRow,
} from "../models/bulkGradeImport.types";

type ApiError = AxiosError<{ message?: string }>;

interface PreviewArgs {
  file: File;
  sheetId: number;
  columnId: number;
}

interface CommitArgs {
  sheetId: number;
  columnId: number;
  rows: BulkGradeImportPreviewRow[];
}

export function useBulkGradeImport() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");

  const resolveError = useCallback(
    (error: unknown) => {
      const ax = error as ApiError;
      if (ax.response?.status === 423) return t("bulkImport.errors.sheetLocked");
      return ax.response?.data?.message ?? t("bulkImport.errors.generic");
    },
    [t],
  );

  const previewMutation = useMutation({
    mutationFn: ({ file, sheetId, columnId }: PreviewArgs) =>
      bulkGradeImportService
        .previewBulkGrades(file, sheetId, columnId)
        .then((res) => res.data),
    onError: (error) => showToast(resolveError(error), false),
  });

  const commitMutation = useMutation({
    mutationFn: ({ sheetId, columnId, rows }: CommitArgs) => {
      const payload: BulkGradeImportCommitRequest = {
        sheetId,
        columnId,
        rows: selectCommitRows(rows),
      };
      return bulkGradeImportService.commitBulkGrades(payload).then((res) => res.data);
    },
    onSuccess: (result, { sheetId }) => {
      showToast(t("bulkImport.toasts.committed", { applied: result.applied }), true);
      void qc.invalidateQueries({ queryKey: qk.sheet(sheetId) });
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

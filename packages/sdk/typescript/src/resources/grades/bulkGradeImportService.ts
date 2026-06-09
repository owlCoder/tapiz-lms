// API calls for the bulk grade import preview/commit flow (assistant only).
import apiClient from "../../services/apiClient";
import type {
  BulkGradeImportCommitRequest,
  BulkGradeImportCommitResult,
  BulkGradeImportPreviewResult,
} from "../../features/grades/models/bulkGradeImport.types";

export const bulkGradeImportService = {
  previewBulkGrades: (file: File, sheetId: number, columnId: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("sheetId", String(sheetId));
    form.append("columnId", String(columnId));
    return apiClient.post<BulkGradeImportPreviewResult>(
      "/score-sheets/bulk-grade-import/preview",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  },

  commitBulkGrades: (payload: BulkGradeImportCommitRequest) =>
    apiClient.post<BulkGradeImportCommitResult>(
      "/score-sheets/bulk-grade-import/commit",
      payload,
    ),
};

// Types for the bulk grade import preview/commit flow.
// Mirrors the POST /api/score-sheets/bulk-grade-import/{preview,commit} backend contract.

export type BulkGradeImportRowStatus = "ok" | "error";

/** A single validated row returned by the preview endpoint. */
export interface BulkGradeImportPreviewRow {
  rowIndex: number;
  studentIdentifier: string;
  resolvedStudentId: number | null;
  value: string;
  status: BulkGradeImportRowStatus;
  error?: string;
}

/** Response body of POST /score-sheets/bulk-grade-import/preview. */
export interface BulkGradeImportPreviewResult {
  sheetId: number;
  columnId: number;
  columnName: string;
  totalRows: number;
  okCount: number;
  errorCount: number;
  rows: BulkGradeImportPreviewRow[];
}

/** One row sent to the commit endpoint (only identifier + value). */
export interface BulkGradeImportCommitRow {
  studentIdentifier: string;
  value: string;
}

/** Request body of POST /score-sheets/bulk-grade-import/commit. */
export interface BulkGradeImportCommitRequest {
  sheetId: number;
  columnId: number;
  rows: BulkGradeImportCommitRow[];
}

/** A single error returned by the commit endpoint. */
export interface BulkGradeImportCommitError {
  studentIdentifier: string;
  error: string;
}

/** Response body of POST /score-sheets/bulk-grade-import/commit. */
export interface BulkGradeImportCommitResult {
  applied: number;
  skipped: number;
  errors: BulkGradeImportCommitError[];
}

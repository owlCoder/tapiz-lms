// Types for the bulk grade import preview/commit flow.
// Mirrors the POST /api/score-sheets/bulk-grade-import/{preview,commit} backend contract.

export type BulkGradeImportRowStatus = "ok" | "error";

/**
 * Stable, locale-agnostic per-row error codes. Consumers map these to localized
 * messages — the API never returns user-facing prose.
 */
export type BulkGradeImportRowErrorCode =
  | "MISSING_IDENTIFIER"
  | "DUPLICATE_IN_FILE"
  | "STUDENT_NOT_FOUND"
  | "VALUE_REQUIRED"
  | "VALUE_NOT_A_NUMBER"
  | "VALUE_NEGATIVE"
  | "VALUE_EXCEEDS_MAX"
  | "STUDENT_UNRESOLVED"
  | "ROW_NOT_FOUND";

/** A single validated row returned by the preview endpoint. */
export interface BulkGradeImportPreviewRow {
  rowIndex: number;
  studentIdentifier: string;
  resolvedStudentId: number | null;
  value: string;
  status: BulkGradeImportRowStatus;
  errorCode?: BulkGradeImportRowErrorCode;
  errorParams?: Record<string, string | number>;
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
  errorCode: BulkGradeImportRowErrorCode;
  errorParams?: Record<string, string | number>;
}

/** Response body of POST /score-sheets/bulk-grade-import/commit. */
export interface BulkGradeImportCommitResult {
  applied: number;
  skipped: number;
  errors: BulkGradeImportCommitError[];
}

/** Status of a single parsed/validated CSV row. */
export type BulkGradeRowStatus = "ok" | "error";

/**
 * Stable, locale-agnostic per-row error codes. The frontend maps these to
 * translated messages; the API never returns user-facing prose.
 */
export type BulkGradeRowErrorCode =
  | "MISSING_IDENTIFIER"
  | "DUPLICATE_IN_FILE"
  | "STUDENT_NOT_FOUND"
  | "VALUE_REQUIRED"
  | "VALUE_NOT_A_NUMBER"
  | "VALUE_NEGATIVE"
  | "VALUE_EXCEEDS_MAX"
  | "STUDENT_UNRESOLVED"
  | "ROW_NOT_FOUND";

/** One row of a parsed grade-import CSV after validation/mapping. */
export interface BulkGradePreviewRow {
  rowIndex: number; // 0-based index of the data row (header excluded)
  studentIdentifier: string; // the raw index/student number from the CSV
  resolvedStudentId: number | null;
  value: string; // the raw grade value from the CSV (trimmed)
  status: BulkGradeRowStatus;
  errorCode?: BulkGradeRowErrorCode; // present when status === "error"
  errorParams?: Record<string, string | number>; // interpolation values (e.g. { max })
}

/** Result of POST /bulk-grade-import/preview — no writes performed. */
export interface BulkGradePreviewResult {
  sheetId: number;
  columnId: number;
  columnName: string;
  totalRows: number;
  okCount: number;
  errorCount: number;
  rows: BulkGradePreviewRow[];
}

/** A single row submitted to the commit endpoint. */
export interface BulkGradeCommitRow {
  studentIdentifier: string;
  value: string;
}

/** Per-row error returned by the commit endpoint. */
export interface BulkGradeCommitError {
  studentIdentifier: string;
  errorCode: BulkGradeRowErrorCode;
  errorParams?: Record<string, string | number>;
}

/** Result of POST /bulk-grade-import/commit. */
export interface BulkGradeCommitResult {
  applied: number;
  skipped: number;
  errors: BulkGradeCommitError[];
}

/** Status of a single parsed/validated CSV row. */
export type BulkGradeRowStatus = "ok" | "error";

/** One row of a parsed grade-import CSV after validation/mapping. */
export interface BulkGradePreviewRow {
  rowIndex: number; // 0-based index of the data row (header excluded)
  studentIdentifier: string; // the raw index/student number from the CSV
  resolvedStudentId: number | null;
  value: string; // the raw grade value from the CSV (trimmed)
  status: BulkGradeRowStatus;
  error?: string; // present when status === "error"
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
  error: string;
}

/** Result of POST /bulk-grade-import/commit. */
export interface BulkGradeCommitResult {
  applied: number;
  skipped: number;
  errors: BulkGradeCommitError[];
}

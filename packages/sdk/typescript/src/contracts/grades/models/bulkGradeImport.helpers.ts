// Pure helpers for the bulk grade import flow (no network, no React).
import type {
  BulkGradeImportCommitRow,
  BulkGradeImportPreviewRow,
} from "./bulkGradeImport.types";

/**
 * Maps preview rows with status "ok" to the minimal commit payload rows.
 * Backend re-validates and skips bad rows, but we only ever submit the
 * rows that already validated to avoid resubmitting known-bad data.
 */
export function selectCommitRows(
  rows: BulkGradeImportPreviewRow[],
): BulkGradeImportCommitRow[] {
  return rows
    .filter((row) => row.status === "ok")
    .map((row) => ({ studentIdentifier: row.studentIdentifier, value: row.value }));
}

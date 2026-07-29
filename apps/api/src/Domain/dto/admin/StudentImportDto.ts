/** Status of a single parsed/validated student-import row. */
export type StudentImportRowStatus = "create" | "conflict" | "error";

/**
 * Stable, locale-agnostic per-row codes. The frontend maps these to translated messages; the API
 * never returns user-facing prose.
 *
 * `conflict` codes describe a student who already exists — the import is create-only, so these rows
 * are reported and skipped, never updated.
 */
export type StudentImportRowCode =
  | "MISSING_FIELD"
  | "DUPLICATE_IN_FILE"
  | "EMAIL_INVALID"
  | "EMAIL_DOMAIN_RESTRICTED"
  | "INDEX_NOT_A_NUMBER"
  | "INDEX_RANGE_INVALID"
  | "ENROLLMENT_YEAR_INVALID"
  | "GROUP_RANGE_INVALID"
  | "EMAIL_ALREADY_IN_USE"
  | "INDEX_ALREADY_REGISTERED";

/** One row of a parsed student-import CSV, after validation. */
export interface StudentImportPreviewRow {
  rowIndex: number; // 0-based index of the data row (header excluded)
  firstName: string;
  lastName: string;
  email: string;
  smer: string;
  indexNumber: string; // raw, so an unparseable value can still be shown back
  enrollmentYear: string;
  grupa: string;
  status: StudentImportRowStatus;
  code?: StudentImportRowCode; // present when status is not "create"
  codeParams?: Record<string, string | number>;
}

/** Result of the dry run — no writes performed. */
export interface StudentImportPreviewResult {
  totalRows: number;
  createCount: number;
  conflictCount: number;
  errorCount: number;
  rows: StudentImportPreviewRow[];
}

/** Result of the commit. `emailsSent` is best-effort; see the service for why it cannot fail. */
export interface StudentImportCommitResult {
  created: number;
  skipped: number;
  emailsSent: number;
  emailsFailed: number;
  rows: StudentImportPreviewRow[];
}

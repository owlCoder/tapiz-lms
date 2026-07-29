export type StudentImportRowStatus = "create" | "conflict" | "error";

/**
 * Stable, locale-agnostic per-row codes. The UI maps these to translated messages — the API never
 * returns user-facing prose.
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

export interface StudentImportRowDto {
  rowIndex: number;
  firstName: string;
  lastName: string;
  email: string;
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  grupa: string;
  status: StudentImportRowStatus;
  code?: StudentImportRowCode;
  codeParams?: Record<string, string | number>;
}

export interface StudentImportPreviewDto {
  totalRows: number;
  createCount: number;
  conflictCount: number;
  errorCount: number;
  rows: StudentImportRowDto[];
}

export interface StudentImportCommitDto {
  created: number;
  skipped: number;
  emailsSent: number;
  emailsFailed: number;
  rows: StudentImportRowDto[];
}

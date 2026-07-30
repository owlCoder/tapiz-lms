import { parseCsv } from "../../../../shared/csv";
import { ALLOWED_STUDENT_EMAIL_SUFFIXES } from "../../../../shared/config";
import { indexKey } from "../../../../shared/studentIdentity";
import type {
  StudentImportPreviewRow,
  StudentImportRowCode,
} from "../../../../Domain/dto/admin/StudentImportDto";
import { structuredError, type StructuredError } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";

/**
 * Accepted header names, lowercased. `grupa` is the only optional column.
 *
 * These mirror the fields the privileged single-student create already accepts, so a roster that
 * imports cleanly describes exactly the same account the manual form would have produced.
 */
export const REQUIRED_HEADERS = ["firstname", "lastname", "email", "smer", "indexnumber", "enrollmentyear"] as const;
export const OPTIONAL_HEADERS = ["grupa"] as const;

/** A raw row keyed by lowercased header name. */
export type RawStudentRow = Record<string, string>;

/** Existing-student lookups, loaded once by the service and shared by preview and commit. */
export interface ExistingStudentLookup {
  /** Lowercased emails already registered anywhere (email is globally unique). */
  emails: Set<string>;
  /** `smer|indexNumber|enrollmentYear` keys already registered. */
  indexKeys: Set<string>;
}

export { indexKey } from "../../../../shared/studentIdentity";

/**
 * Extract data rows from a parsed CSV. Headers are matched case-insensitively in any order.
 *
 * A header problem is returned as a `StructuredError` rather than prose: the missing column
 * names are the useful part, and as `params.columns` the frontend can render them in the
 * user's own language instead of the API dictating the wording.
 */
export function extractStudentRows(csv: string): { rows: RawStudentRow[] } | { headerError: StructuredError } {
  const records = parseCsv(csv).filter((r) => !(r.length === 1 && r[0].trim() === ""));
  if (records.length === 0) return { headerError: structuredError(MessageCode.CSV_EMPTY) };

  const header = records[0].map((h) => h.trim().toLowerCase());
  const missing = REQUIRED_HEADERS.filter((name) => !header.includes(name));
  if (missing.length > 0) {
    return {
      headerError: structuredError(MessageCode.CSV_MISSING_COLUMNS, { columns: missing.join(", ") }),
    };
  }

  const rows = records.slice(1).map((cols) => {
    const row: RawStudentRow = {};
    for (const name of [...REQUIRED_HEADERS, ...OPTIONAL_HEADERS]) {
      const idx = header.indexOf(name);
      row[name] = idx === -1 ? "" : (cols[idx] ?? "").trim();
    }
    return row;
  });
  return { rows };
}

/**
 * Pure validation of raw rows against the existing-student lookups. No I/O.
 *
 * Every rule here is a mirror of `StudentAccountService.register()`. It is duplicated rather than
 * called because the dry run must classify all rows without writing any of them; `register()` is
 * still the only thing that writes, and it re-checks everything on commit, so a drift between the
 * two can cost a row at commit time but can never let an invalid row through.
 */
export function validateStudentRows(
  rows: RawStudentRow[],
  lookup: ExistingStudentLookup,
  currentYear: number,
): StudentImportPreviewRow[] {
  const seenEmails = new Set<string>();
  const seenIndexKeys = new Set<string>();

  return rows.map((row, rowIndex): StudentImportPreviewRow => {
    const base = {
      rowIndex,
      firstName: row.firstname,
      lastName: row.lastname,
      email: row.email,
      smer: row.smer,
      indexNumber: row.indexnumber,
      enrollmentYear: row.enrollmentyear,
      grupa: row.grupa,
    };
    const fail = (
      status: "conflict" | "error",
      code: StudentImportRowCode,
      codeParams?: Record<string, string | number>,
    ): StudentImportPreviewRow => ({ ...base, status, code, codeParams });

    if (!row.firstname || !row.lastname || !row.email || !row.smer || !row.indexnumber || !row.enrollmentyear) {
      return fail("error", "MISSING_FIELD");
    }

    const emailLower = row.email.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) return fail("error", "EMAIL_INVALID");
    const isAcademic = ALLOWED_STUDENT_EMAIL_SUFFIXES.some(
      (suffix) => emailLower.endsWith(`.${suffix}`) || emailLower.endsWith(`@${suffix}`),
    );
    if (!isAcademic) {
      return fail("error", "EMAIL_DOMAIN_RESTRICTED", { domains: ALLOWED_STUDENT_EMAIL_SUFFIXES.join(", ") });
    }

    const indexNumber = Number(row.indexnumber);
    if (!Number.isInteger(indexNumber)) return fail("error", "INDEX_NOT_A_NUMBER");
    if (indexNumber < 1 || indexNumber > 300) return fail("error", "INDEX_RANGE_INVALID");

    const enrollmentYear = Number(row.enrollmentyear);
    if (!Number.isInteger(enrollmentYear) || enrollmentYear < 2012 || enrollmentYear > currentYear) {
      return fail("error", "ENROLLMENT_YEAR_INVALID", { maxYear: currentYear });
    }

    if (row.grupa !== "") {
      const grupa = Number(row.grupa);
      if (!Number.isInteger(grupa) || grupa < 1 || grupa > 100) return fail("error", "GROUP_RANGE_INVALID");
    }

    // Duplicates within the file are caught before the database, so two identical rows cannot
    // both report "create" and then have the second fail confusingly at commit.
    if (seenEmails.has(emailLower)) return fail("error", "DUPLICATE_IN_FILE");
    const key = indexKey(row.smer, indexNumber, enrollmentYear);
    if (seenIndexKeys.has(key)) return fail("error", "DUPLICATE_IN_FILE");

    if (lookup.emails.has(emailLower)) return fail("conflict", "EMAIL_ALREADY_IN_USE");
    if (lookup.indexKeys.has(key)) return fail("conflict", "INDEX_ALREADY_REGISTERED");

    seenEmails.add(emailLower);
    seenIndexKeys.add(key);
    return { ...base, status: "create" };
  });
}

import { parseCsv } from "../../../../shared/csv";
import { BulkGradePreviewRow, BulkGradeRowErrorCode } from "../../../../Domain/dto/scoresheet/BulkGradeImportDto";
import { structuredError, type StructuredError } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";

/** Header name (case-insensitive) for the student identifier column. */
export const STUDENT_ID_HEADER = "indexNumber";
/** Header name (case-insensitive) for the grade value column. */
export const VALUE_HEADER = "value";

/** A raw (studentIdentifier, value) pair extracted from the CSV. */
export interface RawGradeRow {
  studentIdentifier: string;
  value: string;
}

/** Numeric column constraints used during value validation. */
export interface ColumnSpec {
  id: number;
  name: string;
  maxPoints: number | null;
}

/** Context needed to resolve a CSV identifier to an enrolled student id. */
export interface StudentLookup {
  /** Map of normalised index/student number -> studentId for ENROLLED students. */
  enrolledByIndex: Map<string, number>;
}

/** Normalise an index/student number for matching (trim + lowercase). */
export function normalizeIdentifier(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Extract the data rows from a parsed CSV. The header row must contain
 * `indexNumber` and `value` columns (case-insensitive, any order). Returns
 * either the typed rows or a header error message.
 */
export function extractRows(csv: string): { rows: RawGradeRow[] } | { headerError: StructuredError } {
  const records = parseCsv(csv).filter(r => !(r.length === 1 && r[0].trim() === ""));
  if (records.length === 0) return { headerError: structuredError(MessageCode.CSV_EMPTY) };

  const header = records[0].map(h => h.trim().toLowerCase());
  const idIdx = header.indexOf(STUDENT_ID_HEADER.toLowerCase());
  const valIdx = header.indexOf(VALUE_HEADER.toLowerCase());
  if (idIdx === -1 || valIdx === -1) {
    const missing = [
      idIdx === -1 ? STUDENT_ID_HEADER : null,
      valIdx === -1 ? VALUE_HEADER : null,
    ].filter(Boolean).join(", ");
    return { headerError: structuredError(MessageCode.CSV_MISSING_COLUMNS, { columns: missing }) };
  }

  const rows: RawGradeRow[] = records.slice(1).map(cols => ({
    studentIdentifier: (cols[idIdx] ?? "").trim(),
    value: (cols[valIdx] ?? "").trim(),
  }));
  return { rows };
}

/**
 * Pure validation/mapping of raw grade rows against a target column and the
 * set of enrolled students. No I/O. Marks duplicates (same identifier appearing
 * more than once) as errors after the first occurrence.
 */
export function validateGradeRows(
  rows: RawGradeRow[],
  column: ColumnSpec,
  lookup: StudentLookup,
): BulkGradePreviewRow[] {
  const seen = new Set<string>();

  return rows.map((row, rowIndex): BulkGradePreviewRow => {
    const base = {
      rowIndex,
      studentIdentifier: row.studentIdentifier,
      value: row.value,
    };

    if (row.studentIdentifier === "") {
      return { ...base, resolvedStudentId: null, status: "error", errorCode: "MISSING_IDENTIFIER" };
    }

    const key = normalizeIdentifier(row.studentIdentifier);
    if (seen.has(key)) {
      return { ...base, resolvedStudentId: null, status: "error", errorCode: "DUPLICATE_IN_FILE" };
    }
    seen.add(key);

    const resolvedStudentId = lookup.enrolledByIndex.get(key) ?? null;
    if (resolvedStudentId === null) {
      return { ...base, resolvedStudentId: null, status: "error", errorCode: "STUDENT_NOT_FOUND" };
    }

    const valueError = validateValue(row.value, column);
    if (valueError) {
      return { ...base, resolvedStudentId, status: "error", errorCode: valueError.code, errorParams: valueError.params };
    }

    return { ...base, resolvedStudentId, status: "ok" };
  });
}

/** A value-validation failure as a stable code plus optional interpolation params. */
export interface ValueError {
  code: BulkGradeRowErrorCode;
  params?: Record<string, string | number>;
}

/** Validate a single numeric grade value against the column's maxPoints. */
export function validateValue(value: string, column: ColumnSpec): ValueError | null {
  if (value === "") return { code: "VALUE_REQUIRED" };
  const num = Number(value);
  if (!Number.isFinite(num)) return { code: "VALUE_NOT_A_NUMBER" };
  if (num < 0) return { code: "VALUE_NEGATIVE" };
  if (column.maxPoints !== null && num > column.maxPoints) {
    return { code: "VALUE_EXCEEDS_MAX", params: { max: column.maxPoints } };
  }
  return null;
}

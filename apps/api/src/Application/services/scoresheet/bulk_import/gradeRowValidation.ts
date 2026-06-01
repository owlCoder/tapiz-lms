import { parseCsv } from "../../../../shared/csv";
import { BulkGradePreviewRow } from "../../../../Domain/dto/scoresheet/BulkGradeImportDto";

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
export function extractRows(csv: string): { rows: RawGradeRow[] } | { headerError: string } {
  const records = parseCsv(csv).filter(r => !(r.length === 1 && r[0].trim() === ""));
  if (records.length === 0) return { headerError: "CSV je prazan" };

  const header = records[0].map(h => h.trim().toLowerCase());
  const idIdx = header.indexOf(STUDENT_ID_HEADER.toLowerCase());
  const valIdx = header.indexOf(VALUE_HEADER.toLowerCase());
  if (idIdx === -1 || valIdx === -1) {
    return { headerError: `CSV mora imati kolone '${STUDENT_ID_HEADER}' i '${VALUE_HEADER}'` };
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
      return { ...base, resolvedStudentId: null, status: "error", error: "Nedostaje identifikator studenta" };
    }

    const key = normalizeIdentifier(row.studentIdentifier);
    if (seen.has(key)) {
      return { ...base, resolvedStudentId: null, status: "error", error: "Duplikat studenta u fajlu" };
    }
    seen.add(key);

    const resolvedStudentId = lookup.enrolledByIndex.get(key) ?? null;
    if (resolvedStudentId === null) {
      return { ...base, resolvedStudentId: null, status: "error", error: "Student nije pronađen ili nije upisan" };
    }

    const valueError = validateValue(row.value, column);
    if (valueError) {
      return { ...base, resolvedStudentId, status: "error", error: valueError };
    }

    return { ...base, resolvedStudentId, status: "ok" };
  });
}

/** Validate a single numeric grade value against the column's maxPoints. */
export function validateValue(value: string, column: ColumnSpec): string | null {
  if (value === "") return "Vrednost je obavezna";
  const num = Number(value);
  if (!Number.isFinite(num)) return "Vrednost mora biti broj";
  if (num < 0) return "Vrednost ne može biti negativna";
  if (column.maxPoints !== null && num > column.maxPoints) {
    return `Vrednost prelazi maksimum (${column.maxPoints})`;
  }
  return null;
}

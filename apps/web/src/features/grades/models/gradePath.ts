/** The scale of Serbian higher education: the lowest total for each passing grade, out of 100. */
export const GRADE_THRESHOLDS = [
  { grade: 6, points: 51 },
  { grade: 7, points: 61 },
  { grade: 8, points: 71 },
  { grade: 9, points: 81 },
  { grade: 10, points: 91 },
] as const;

export const SCALE_MAX = 100;

export function gradeFor(points: number): number | null {
  return [...GRADE_THRESHOLDS].reverse().find((entry) => points >= entry.points)?.grade ?? null;
}

interface PathColumn {
  id: number;
  type: string;
  maxPoints?: number | null;
}

export interface GradeTotal {
  earned: number;
  /** Points that can still be won on parts with no result yet; null when the sheet cannot tell. */
  open: number | null;
}

/**
 * The total to hold against the grade scale, or null when the sheet does not add up to 100.
 * A teacher's formula column is authoritative: with exactly one worth 100 it is the total, and with
 * any other formula nothing is guessed. Without formulas the numeric parts are added up.
 */
export function gradeTotal(columns: PathColumn[], cells: Record<string, string>): GradeTotal | null {
  const formulas = columns.filter((column) => column.type === "formula");
  if (formulas.length > 0) {
    const totals = formulas.filter((column) => column.maxPoints === SCALE_MAX);
    if (totals.length !== 1) return null;
    const value = parseFloat(cells[totals[0]!.id] ?? "");
    return Number.isNaN(value) ? null : { earned: value, open: null };
  }

  const parts = columns.filter((column) => column.type === "number" && column.maxPoints);
  if (parts.reduce((sum, column) => sum + column.maxPoints!, 0) !== SCALE_MAX) return null;
  let earned = 0;
  let open = 0;
  for (const column of parts) {
    const value = parseFloat(cells[column.id] ?? "");
    if (Number.isNaN(value)) open += column.maxPoints!;
    else earned += value;
  }
  return { earned, open };
}

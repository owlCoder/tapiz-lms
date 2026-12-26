import type { useStudentSheetView } from "../../scoresheet";
import { effectivePassThreshold } from "../../../utils/scoreSheet";

/**
 * Sum of the numeric columns that have a maximum, plus how many pass thresholds are unmet.
 * Only shown when the teacher has no formula column of their own: a formula is the authoritative
 * total, and adding it to its own inputs would double count. Nothing here is a final grade.
 */
type StudentSheetView = NonNullable<ReturnType<typeof useStudentSheetView>["data"]>;

export function summarizeSheet(
  columns: StudentSheetView["columns"],
  cells: Record<string, string>,
): { earned: number; max: number; requirements: number; failed: number } | null {
  if (columns.some((c) => c.type === "formula")) return null;
  const scored = columns.filter((c) => c.type === "number" && c.maxPoints);
  if (scored.length < 2) return null;
  let earned = 0;
  let max = 0;
  let requirements = 0;
  let failed = 0;
  for (const col of scored) {
    const value = parseFloat(cells[col.id] ?? "");
    max += col.maxPoints ?? 0;
    if (!isNaN(value)) earned += value;
    const threshold = effectivePassThreshold(col);
    if (threshold != null) {
      requirements += 1;
      if (isNaN(value) || value < threshold) failed += 1;
    }
  }
  return { earned, max, requirements, failed };
}

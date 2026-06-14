import type { ScoresheetBody } from "../schemas/scoresheet.schema";

export interface ColStats {
  count:     number;
  sum:       number | null;
  average:   number | null;
  min:       number | null;
  max:       number | null;
  median:    number | null;
  stdDev:    number | null;
  maxPoints: number | null;
}

export interface StudentSummary {
  studentName:  string | undefined;
  indexNumber:  string | undefined;
  total:        number;
  maxTotal:     number;
  pct:          number | null;
}

type Col = ScoresheetBody["columns"][number];
type Row = ScoresheetBody["rows"][number];

function calcMedian(arr: number[]): number {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : sorted[mid]!;
}

function calcStdDev(values: number[], mean: number): number {
  return Math.sqrt(
    values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length,
  );
}

export function calcStatistics(
  rows: Row[],
  cols: Col[],
): Record<string, ColStats> {
  const stats: Record<string, ColStats> = {};

  for (const col of cols) {
    const key    = String(col.id);
    const values: number[] = [];

    for (const row of rows) {
      const val = row.computedCells?.[key];
      if (val !== undefined && val !== null && val !== "") {
        const n = parseFloat(String(val));
        if (!isNaN(n)) values.push(n);
      }
    }

    if (values.length > 0) {
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      stats[key] = {
        count:     values.length,
        sum,
        average:   avg,
        min:       Math.min(...values),
        max:       Math.max(...values),
        median:    calcMedian(values),
        stdDev:    calcStdDev(values, avg),
        maxPoints: col.maxPoints ?? null,
      };
    } else {
      stats[key] = {
        count: 0, sum: null, average: null, min: null,
        max: null, median: null, stdDev: null,
        maxPoints: col.maxPoints ?? null,
      };
    }
  }

  return stats;
}

export function calcStudentSummaries(rows: Row[], gradedCols: Col[]): StudentSummary[] {
  return rows.map((row) => {
    let total = 0, maxTotal = 0;
    for (const col of gradedCols) {
      const val = row.computedCells?.[String(col.id)];
      const n   = parseFloat(String(val));
      if (!isNaN(n) && col.maxPoints) {
        total    += n;
        maxTotal += col.maxPoints;
      }
    }
    return {
      studentName: row.studentName,
      indexNumber: row.indexNumber,
      total,
      maxTotal,
      pct: maxTotal > 0 ? (total / maxTotal) * 100 : null,
    };
  });
}

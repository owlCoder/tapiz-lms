import type { ColumnDef, RowDef } from "../schemas/scoresheet.schema";

export interface ColStats {
  count:     number;
  sum:       number | null;
  average:   number | null;
  min:       number | null;
  max:       number | null;
  median:    number | null;
  stdDev:    number | null;
  maxPoints: number | null;
  passRate:  number | null;
}

export function calculateStatistics(
  rows: RowDef[],
  visibleCols: ColumnDef[],
): Record<string, ColStats> {
  const statistics: Record<string, ColStats> = {};

  for (const col of visibleCols) {
    const values: number[] = [];

    for (const row of rows) {
      const val = row.computedCells?.[col.id];
      if (val !== undefined && val !== null && val !== "") {
        const num = parseFloat(String(val));
        if (!isNaN(num)) values.push(num);
      }
    }

    if (values.length > 0) {
      const sum    = values.reduce((a, b) => a + b, 0);
      const avg    = sum / values.length;
      const sorted = [...values].sort((a, b) => a - b);
      const mid    = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 === 0
        ? (sorted[mid - 1]! + sorted[mid]!) / 2
        : sorted[mid]!;
      const stdDev = Math.sqrt(
        values.map(v => Math.pow(v - avg, 2)).reduce((a, b) => a + b, 0) / values.length,
      );
      const maxPts        = col.maxPoints ?? null;
      const passThreshold = maxPts ? maxPts * 0.6 : null;
      const passCount     = passThreshold ? values.filter(v => v >= passThreshold).length : null;

      statistics[col.id] = {
        count: values.length,
        sum,
        average: avg,
        min: Math.min(...values),
        max: Math.max(...values),
        median,
        stdDev,
        maxPoints: maxPts,
        passRate: passCount !== null ? (passCount / values.length) * 100 : null,
      };
    } else {
      statistics[col.id] = {
        count: 0,
        sum: null, average: null, min: null, max: null,
        median: null, stdDev: null,
        maxPoints: col.maxPoints ?? null,
        passRate: null,
      };
    }
  }

  return statistics;
}

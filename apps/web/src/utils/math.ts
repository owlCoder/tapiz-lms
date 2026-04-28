// Shared numeric utilities.
export function pct(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

/**
 * Normalise the `totalStudents` field from AttendanceStats.
 * The backend may send either a plain number OR an array of `{count: string}` objects.
 */
export function resolveTotalStudents(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0];
    if (first && typeof first === "object" && "count" in first) {
      const val = Number((first as { count: unknown }).count);
      return isNaN(val) ? 0 : val;
    }
  }
  return 0;
}

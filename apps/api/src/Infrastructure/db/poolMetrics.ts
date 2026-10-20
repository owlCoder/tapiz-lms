/** mysql2 promise pools expose their native core as `pool`; counts never acquire a connection. */
export function mysqlPoolMetrics(pool: unknown): { total: number; active: number; waiting: number } {
  const core = (pool as { pool?: { _allConnections?: { length?: number }; _freeConnections?: { length?: number }; _connectionQueue?: { length?: number } } } | null)?.pool;
  const count = (value: unknown): number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const total = count(core?._allConnections?.length);
  return { total, active: Math.max(0, total - count(core?._freeConnections?.length)), waiting: count(core?._connectionQueue?.length) };
}

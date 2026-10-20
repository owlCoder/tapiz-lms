import { sql, type SQL, type SQLWrapper } from "drizzle-orm";

/**
 * MySQL has no ILIKE. The schema uses case-sensitive `utf8mb4_0900_bin`, so compare under the
 * accent-sensitive, case-insensitive collation to keep PostgreSQL ILIKE semantics ("Č" matches
 * "č" but not "c").
 */
export function ilike(column: SQLWrapper, pattern: string): SQL {
  return sql`${column} COLLATE utf8mb4_0900_as_ci LIKE ${pattern}`;
}

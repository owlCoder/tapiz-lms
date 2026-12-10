import { sql, type SQL, type SQLWrapper } from "drizzle-orm";

/**
 * Substring search that ignores case and diacritics, so "radovanovic" finds "Radovanović". The
 * columns use the case- and accent-sensitive `utf8mb4_0900_bin`, hence the explicit collation.
 * It has to be one both MySQL and TiDB accept: TiDB rejects `utf8mb4_0900_as_ci`.
 */
export function ilike(column: SQLWrapper, pattern: string): SQL {
  return sql`${column} COLLATE utf8mb4_0900_ai_ci LIKE ${pattern}`;
}

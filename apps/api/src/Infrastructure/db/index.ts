import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// DATABASE_URL takes priority so a future pooled endpoint (PgBouncer/Supavisor)
// can be dropped in via one env var without touching this file; DB_* remains
// the fallback for the current direct Aiven connection.
const connectionOptions = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT ?? "5432"),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };

export const pool = new Pool({
  ...connectionOptions,
  // Force UTF-8 so Serbian characters (ž, č, š …) round-trip correctly.
  // Without this, `pg` may negotiate a Windows-1252 client encoding when the
  // OS locale is non-UTF-8, causing Zod enum validation to fail on sessionType.
  client_encoding: "UTF8",
  ssl: process.env.DB_SSL === "true"
    ? { rejectUnauthorized: process.env.DB_SSL_CA ? true : false, ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n") } : {}) }
    : false,
  // Vercel serverless: keep max=1 (Aiven free tier, 20 total connections).
  // Docker/long-running: set DB_POOL_MAX=10 (or higher) via env.
  max: parseInt(process.env.DB_POOL_MAX ?? "1"),
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 8000,
  // statement_timeout is intentionally NOT set here: `pg` sends it as a startup
  // parameter, which stock PgBouncer transaction-mode pooling can reject unless
  // explicitly allow-listed. query_timeout below is a client-side timeout (no
  // startup parameter) and covers the same "don't hang forever" need.
  query_timeout: 8000,
  allowExitOnIdle: true,
});

// On Vercel, an instance is frozen as soon as its response is sent, so the idle timer above never
// fires and the connection stays open on Aiven until the instance is reaped. Those idle-but-held
// connections count against the 20-connection limit. This keeps the instance alive just past
// idleTimeoutMillis after the last query so the pool closes the connection first. No-op off Vercel.
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
export type Db = typeof db;

/**
 * Phase-0 sharding seam (campus-sharding analysis, 2026-07-16): resolve the database
 * for a tenant. Today every tenant shares the single pool above, so this returns `db`
 * unconditionally — but NEW repositories/services should obtain their handle through
 * this function (passing the request's `c.get("tenant")`) so that a future Campus-plan
 * tenant with a physically separate database only requires changing this one function.
 */
export function getDb(_tenant?: { universityId: number | null; facultyId: number | null }): Db {
  return db;
}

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

/**
 * Vercel only (called by api/index.ts before each response is written): close every idle pooled
 * connection now.
 *
 * Vercel freezes an instance as soon as its response is sent, so the idle timer above never fires
 * and a warm-but-idle instance keeps its Postgres connection open until Vercel reaps it, minutes
 * later. A 100-scan load test on the dev preview left the 20-slot Aiven database refusing every new
 * connection for about ten minutes afterwards. `attachDatabasePool` (@vercel/functions) addresses
 * the same problem but depends on the platform request context and `waitUntil`; closing idle
 * clients ourselves does not, costs one reconnect per DB-using request, and was verified under
 * load to leave zero connections behind.
 *
 * Checked-out clients (a concurrent request mid-query) are untouched. `_idle`/`_remove` are
 * pg-pool internals (stable through 3.x); if they ever disappear this degrades to a no-op.
 */
export async function releaseIdleDbConnections(timeoutMs = 300): Promise<void> {
  const internals = pool as unknown as {
    _idle?: Array<{ client: unknown }>;
    _remove?: (client: unknown, callback?: () => void) => void;
  };
  if (!Array.isArray(internals._idle) || typeof internals._remove !== "function") return;
  const remove = internals._remove;
  // Snapshot first: _remove() mutates _idle synchronously, so no concurrent request can be handed
  // a client that is being closed.
  const idle = internals._idle.map((item) => item.client);
  if (idle.length === 0) return;
  const closed = Promise.all(idle.map((client) => new Promise<void>((resolve) => remove.call(pool, client, resolve))));
  await Promise.race([closed, new Promise<void>((resolve) => setTimeout(resolve, timeoutMs).unref())]);
}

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

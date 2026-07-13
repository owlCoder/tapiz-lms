/**
 * DB connection — Neon Postgres (production) with a local-Postgres fallback
 * for offline dev/testing (Docker Compose).
 *
 * Why the conditional instead of a full driver-abstraction layer: Neon's
 * `@neondatabase/serverless` HTTP driver only works against an actual Neon
 * endpoint (it speaks Neon's HTTP/WebSocket proxy protocol, not raw
 * Postgres wire protocol) — it cannot point at a plain `postgres://localhost`
 * container. Since this repo's local dev/testing loop uses a plain Postgres
 * container (see ../../docker-compose.yml) standing in for Neon, we detect
 * that case by hostname and swap to `drizzle-orm/node-postgres` + `pg` for a
 * real TCP connection. Production (`DATABASE_URL` pointing at `neon.tech`)
 * always uses the serverless HTTP driver — no pool-limit concerns on Vercel.
 *
 * This is intentionally a single small conditional in one file, not a new
 * abstraction/interface layer — the two drivers already share the same
 * drizzle-orm query builder surface for everything this service uses.
 */
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Missing required env variable: DATABASE_URL");
}

const isNeon = /neon\.tech/i.test(databaseUrl);

export type Db =
  | ReturnType<typeof createNeonDb>
  | ReturnType<typeof createNodePgDb>;

function createNeonDb(url: string) {
  // Lazy require so the node-postgres path never pulls in the neon driver
  // and vice versa — keeps bundling simple, no behavioral difference.
  const { neon } = require("@neondatabase/serverless") as typeof import("@neondatabase/serverless");
  const { drizzle } = require("drizzle-orm/neon-http") as typeof import("drizzle-orm/neon-http");
  const sql = neon(url);
  return drizzle(sql, { schema });
}

function createNodePgDb(url: string) {
  const { Pool } = require("pg") as typeof import("pg");
  const { drizzle } = require("drizzle-orm/node-postgres") as typeof import("drizzle-orm/node-postgres");
  const pool = new Pool({ connectionString: url });
  return drizzle(pool, { schema });
}

export const db: Db = isNeon ? createNeonDb(databaseUrl) : createNodePgDb(databaseUrl);

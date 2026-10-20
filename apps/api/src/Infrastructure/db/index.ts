import { drizzle } from "drizzle-orm/mysql2";
import mysql, { type PoolOptions } from "mysql2/promise";
import * as schema from "./schema";

const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");
const useTls = process.env.DB_SSL === "true";
const parsedDatabaseUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;
if (parsedDatabaseUrl && !["mysql:", "mysql2:"].includes(parsedDatabaseUrl.protocol)) {
  throw new Error("DATABASE_URL must use the mysql:// protocol.");
}
const host = parsedDatabaseUrl?.hostname ?? process.env.DB_HOST ?? "localhost";
const localStackHost = host === "mysql" && process.env.NODE_ENV !== "production" && process.env.TAPIZ_LOCAL_STACK === "tapiz-mysql-local";
const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(host) || localStackHost;
if (!isLocalHost && (!useTls || !sslCa)) {
  throw new Error("Remote MySQL connections require DB_SSL=true and a trusted DB_SSL_CA.");
}

const connectionOptions: PoolOptions = {
  host,
  port: Number.parseInt(parsedDatabaseUrl?.port || process.env.DB_PORT || "3306", 10),
  user: parsedDatabaseUrl ? decodeURIComponent(parsedDatabaseUrl.username) : process.env.DB_USER,
  password: parsedDatabaseUrl ? decodeURIComponent(parsedDatabaseUrl.password) : process.env.DB_PASSWORD,
  database: parsedDatabaseUrl ? decodeURIComponent(parsedDatabaseUrl.pathname.slice(1)) : process.env.DB_NAME,
  timezone: "Z",
  dateStrings: false,
  connectionLimit: Number.parseInt(process.env.DB_POOL_MAX ?? "1", 10),
  // Timer-based cleanup is a fallback; Vercel freezes before it can run, so the
  // explicit releaseIdleDbConnections hook below removes free clients per request.
  maxIdle: 0,
  idleTimeout: 5_000,
  connectTimeout: 8_000,
  enableKeepAlive: true,
  ...(useTls
    ? {
        // Require a CA for remote TLS. Never silently accept an unverifiable server.
        ssl: sslCa ? { ca: sslCa, rejectUnauthorized: true } : { rejectUnauthorized: true },
      }
    : {}),
};

export const pool = mysql.createPool(connectionOptions);

// mysql2 schedules an idle-connection cleanup timeout whenever maxIdle < connectionLimit.
// Keep its periodic eviction active, but do not let that maintenance timer alone keep a
// serverless/test process alive. mysql2 recreates the timer each second, so unref every
// replacement through the existing private hook as well as the initial timer.
type MysqlPoolCore = {
  _removeIdleTimeoutConnections?: () => void;
  _removeIdleTimeoutConnectionsTimer?: { unref?: () => unknown };
};
const mysqlPoolCore = (pool as unknown as { pool: MysqlPoolCore }).pool;
const removeIdleTimeoutConnections = mysqlPoolCore._removeIdleTimeoutConnections;
if (removeIdleTimeoutConnections) {
  mysqlPoolCore._removeIdleTimeoutConnections = () => {
    removeIdleTimeoutConnections.call(mysqlPoolCore);
    mysqlPoolCore._removeIdleTimeoutConnectionsTimer?.unref?.();
  };
  mysqlPoolCore._removeIdleTimeoutConnectionsTimer?.unref?.();
}

const queryTimeoutMs = Number.parseInt(process.env.DB_QUERY_TIMEOUT_MS ?? "8000", 10);
type TimeoutQueryTarget = {
  query: (...args: unknown[]) => unknown;
  execute: (...args: unknown[]) => unknown;
};
function addQueryTimeout(target: TimeoutQueryTarget): void {
  for (const method of ["query", "execute"] as const) {
    const original = target[method].bind(target);
    target[method] = ((statement: unknown, values?: unknown, ...rest: unknown[]) => {
      if (typeof statement === "string") {
        return original({ sql: statement, timeout: queryTimeoutMs }, values, ...rest);
      }
      if (statement && typeof statement === "object") {
        // Pool.query passes an already constructed mysql2 Query command to the raw
        // connection. Its prototype/callback/event state must remain intact.
        const prototype = Object.getPrototypeOf(statement);
        if (prototype === Object.prototype || prototype === null) {
          return original({ ...statement, timeout: queryTimeoutMs }, values, ...rest);
        }
      }
      return original(statement, values, ...rest);
    }) as TimeoutQueryTarget[typeof method];
  }
}
const poolInternals = pool as unknown as {
  pool?: { on?: (event: string, listener: (connection: TimeoutQueryTarget) => void) => void };
};
addQueryTimeout(pool as unknown as TimeoutQueryTarget);
poolInternals.pool?.on?.("connection", addQueryTimeout);
// DATETIME columns hold UTC instants. NOW()/CURRENT_TIMESTAMP(6) defaults and ISO values with a
// `Z` offset are interpreted in the *session* time zone, so pin it on every new connection instead
// of trusting the server default (Aiven's can differ). Commands queue in order on a connection, so
// this runs before the connection's first application query.
poolInternals.pool?.on?.("connection", (connection) => {
  connection.query("SET time_zone = '+00:00'", () => {});
});
export const db = drizzle(pool, { schema, mode: "default" });
export type Db = typeof db;
export function closeDb(): Promise<void> {
  return pool.end();
}

/** Called before serverless responses to clear idle clients before the runtime freezes.
 * mysql2 has no public per-idle-connection eviction API, so use its installed ring queue.
 */
export async function releaseIdleDbConnections(): Promise<void> {
  const corePool = poolInternals.pool as unknown as {
    _freeConnections?: { length: number; get?: (index: number) => unknown; removeOne?: (index: number) => unknown };
  } | undefined;
  const free = corePool?._freeConnections;
  if (!free || typeof free.get !== "function" || typeof free.removeOne !== "function") return;
  // Remove each idle connection from the free queue before destroying it. Checked-out
  // connections never appear in this queue and remain untouched during active requests.
  const idleSnapshot = Array.from({ length: free.length }, (_, index) => free.get?.(index));
  for (const connection of idleSnapshot) {
    let index = -1;
    for (let currentIndex = 0; currentIndex < free.length; currentIndex += 1) {
      if (free.get(currentIndex) === connection) {
        index = currentIndex;
        break;
      }
    }
    if (index < 0) continue;
    free.removeOne(index);
    (connection as { destroy?: () => void }).destroy?.();
  }
}

export function getDb(_tenant?: { universityId: number | null; facultyId: number | null }): Db {
  return db;
}

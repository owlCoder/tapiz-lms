/**
 * Proves a refresh token issued before a seasonal cutover survives the move to the promoted
 * target: login against the pre-cutover writer (A), carry its refresh_tokens rows to the target
 * (B), prove that landing is complete (a row-for-row barrier, not just "rows were sent"), carry
 * the AUTO_INCREMENT state across, then point a freshly spawned server process at B and refresh
 * from there. Rotation and replay protection must still hold on B.
 *
 * MySQL port: the PostgreSQL version drove logical replication (publication/subscription, WAL
 * barrier, `sync-sequences.mjs`) through `ops/vps/replication/local-test`. Those are PostgreSQL
 * mechanisms with no MySQL counterpart in this repository, so the transfer here is an explicit,
 * transactional copy of the refresh_tokens rows the login produced, followed by the same
 * barrier/sequence checks expressed in MySQL terms. The app-level claim — a token issued against
 * A is honored, rotated and then replay-rejected against B — is unchanged.
 *
 * Excluded from `npm test` (see tests/e2e/smoke.e2e.ts's own note) — this needs two migrated
 * local MySQL databases and two spawned server processes, so a developer opts in explicitly:
 *
 *   DB_HOST=127.0.0.1 DB_PORT=… DB_USER=… DB_PASSWORD=… DB_NAME=<source> DB_TARGET_NAME=<target> \
 *     npm run test:e2e:refresh-continuity
 *
 * Both databases must already exist on the same local server, be disposable and have the
 * versioned migrations (apps/api/drizzle) applied. The test creates its own synthetic student on
 * both sides (no demo seeder) and removes it and its refresh/login rows afterwards.
 * Local only: never a remote/managed MySQL, never production.
 */
import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import bcrypt from "bcrypt";
import mysql, { type Connection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

const API_DIR = path.resolve(import.meta.dirname, "../..");

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];
const sourceDbName = process.env.DB_NAME;
const targetDbName = process.env.DB_TARGET_NAME;
const enabled = !!process.env.DB_HOST && !!sourceDbName && !!targetDbName;
const SKIP_REASON = "set DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME (source) and DB_TARGET_NAME (target) for two migrated local MySQL databases";

const JWT_SECRET = "e2e-refresh-continuity-jwt-secret";
const JWT_REFRESH_SECRET = "e2e-refresh-continuity-jwt-refresh-secret";
const SYNTHETIC_PASSWORD = `E2e-${randomUUID()}`;
const SYNTHETIC_EMAIL = `e2e-refresh-${randomUUID()}@example.invalid`;

const PORT_A = 33101;
const PORT_B = 33102;

function connectionConfig(database: string) {
  return {
    host: process.env.DB_HOST!,
    port: Number.parseInt(process.env.DB_PORT ?? "3306", 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    timezone: "Z",
  };
}

function openDb(database: string): Promise<Connection> {
  return mysql.createConnection(connectionConfig(database));
}

/** Creates the same synthetic, approved student (same id) on both sides, as a shared seed would. */
async function createSyntheticStudent(source: Connection, target: Connection): Promise<number> {
  const passwordHash = await bcrypt.hash(SYNTHETIC_PASSWORD, 4);
  const indexNumber = 900_000 + Math.floor(Math.random() * 99_999);
  const insert = "INSERT INTO `students` (`id`, `firstName`, `lastName`, `email`, `passwordHash`, `indexNumber`, `enrollmentYear`, `isActive`, `isApproved`) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, TRUE)";
  const [created] = await source.execute<ResultSetHeader>(insert, [null, "Synthetic", "Refresh", SYNTHETIC_EMAIL, passwordHash, indexNumber, 2099]);
  const studentId = created.insertId;
  await target.execute(insert, [studentId, "Synthetic", "Refresh", SYNTHETIC_EMAIL, passwordHash, indexNumber, 2099]);
  return studentId;
}

async function removeSyntheticStudent(db: Connection, studentId: number): Promise<void> {
  await db.execute("DELETE FROM `refresh_tokens` WHERE `user_id` = ? AND `role` = 'student'", [studentId]);
  await db.execute("DELETE FROM `login_events` WHERE `user_id` = ? AND `role` = 'student'", [studentId]);
  await db.execute("DELETE FROM `students` WHERE `id` = ? AND `email` = ?", [studentId, SYNTHETIC_EMAIL]);
}

function spawnServer(database: string, port: number): Promise<ChildProcess> {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DB_HOST: process.env.DB_HOST,
    DB_PORT: process.env.DB_PORT,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DB_NAME: database,
    DB_SSL: "false",
    DB_POOL_MAX: "5",
    PORT: String(port),
    DOCS_PORT: "0",
    NODE_ENV: "test",
    DISABLE_BACKGROUND_WORKERS: "true",
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    JWT_EXPIRY: "8h",
    JWT_REFRESH_EXPIRY: "7d",
    CRON_SECRET: "e2e-refresh-continuity-cron-secret",
    SALT_ROUNDS: "4",
    CLIENT_URL: "http://localhost:5173",
    ALLOWED_STUDENT_EMAIL_SUFFIXES: "ac.rs,edu.rs",
    // Empty (not unset) so a DATABASE_URL in apps/api/.env cannot win over DB_* in the child.
    DATABASE_URL: "",
  };
  delete env.DB_TARGET_NAME;
  const child = spawn("npx", ["tsx", "src/index.ts"], { cwd: API_DIR, env, stdio: "pipe" });
  let stderr = "";
  child.stderr?.on("data", (chunk) => { stderr += chunk.toString(); });
  child.stdout?.on("data", (chunk) => { stderr += chunk.toString(); });

  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 30_000;
    const poll = async () => {
      if (Date.now() > deadline) {
        reject(new Error(`Server on port ${port} did not become ready in time. stderr:\n${stderr}`));
        return;
      }
      try {
        const res = await fetch(`http://localhost:${port}/api/health/live`);
        if (res.ok) {
          resolve(child);
          return;
        }
      } catch {
        // not up yet
      }
      setTimeout(poll, 300);
    };
    poll();
  });
}

async function stopServer(child: ChildProcess): Promise<void> {
  child.kill("SIGTERM");
  await new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
    setTimeout(resolve, 5000);
  });
}

type RefreshTokenRow = RowDataPacket & { id: number; jti: string } & Record<string, unknown>;

async function readRefreshTokens(db: Connection, studentId: number): Promise<RefreshTokenRow[]> {
  const [rows] = await db.query<RefreshTokenRow[]>(
    "SELECT * FROM `refresh_tokens` WHERE `user_id` = ? AND `role` = 'student' ORDER BY `id`",
    [studentId],
  );
  return rows;
}

/** InnoDB's next AUTO_INCREMENT value, bypassing information_schema's cached statistics. */
async function nextAutoIncrement(db: Connection): Promise<number> {
  await db.query("SET SESSION information_schema_stats_expiry = 0");
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT `AUTO_INCREMENT` AS next_id FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?",
    ["refresh_tokens"],
  );
  return Number(rows[0]?.next_id ?? 1);
}

let source: Connection | undefined;
let target: Connection | undefined;
let studentId: number | undefined;
let serverA: ChildProcess | undefined;
let serverB: ChildProcess | undefined;
let refreshToken: string;

before(async () => {
  if (!enabled) return;
  assert.ok(LOCAL_HOSTS.includes(process.env.DB_HOST!), "refresh-continuity e2e runs against a local MySQL only");
  assert.ok(!process.env.DATABASE_URL, "use DB_* variables, not DATABASE_URL");
  assert.notEqual(sourceDbName, targetDbName, "source and target must be different databases");
  source = await openDb(sourceDbName!);
  target = await openDb(targetDbName!);
  studentId = await createSyntheticStudent(source, target);
}, { timeout: 120_000 });

after(async () => {
  if (serverA) await stopServer(serverA);
  if (serverB) await stopServer(serverB);
  for (const db of [source, target]) {
    if (!db) continue;
    if (studentId !== undefined) await removeSyntheticStudent(db, studentId);
    await db.end();
  }
});

test("refresh token issued before promotion is honored after promotion to the promoted target", { skip: enabled ? false : SKIP_REASON, timeout: 120_000 }, async () => {
  assert.ok(source && target && studentId !== undefined);

  // 1. Login against A (the pre-cutover writer) and capture a real refresh token.
  serverA = await spawnServer(sourceDbName!, PORT_A);
  const loginRes = await fetch(`http://localhost:${PORT_A}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: SYNTHETIC_EMAIL, password: SYNTHETIC_PASSWORD }),
  });
  const loginBodyText = await loginRes.text();
  assert.equal(loginRes.status, 200, `login against the source failed: ${loginBodyText}`);
  const loginBody = JSON.parse(loginBodyText) as { refreshToken?: string; token?: string };
  assert.ok(loginBody.refreshToken, "login response must include a refreshToken");
  refreshToken = loginBody.refreshToken!;

  await stopServer(serverA);
  serverA = undefined;

  // 2. Carry only refresh_tokens across, as the PostgreSQL version published only that table:
  // `students` already exists identically on both sides, so copying it would collide on the PK.
  const sourceRows = await readRefreshTokens(source, studentId);
  assert.ok(sourceRows.length > 0, "the login must have written a refresh_tokens row on the source");
  await target.beginTransaction();
  try {
    for (const row of sourceRows) {
      const columns = Object.keys(row);
      await target.execute(
        `INSERT INTO \`refresh_tokens\` (${columns.map((column) => `\`${column}\``).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
        columns.map((column) => row[column] ?? null) as (string | number | Date | null)[],
      );
    }
    await target.commit();
  } catch (error) {
    await target.rollback();
    throw error;
  }

  // 3. Barrier: prove the target holds exactly the source's rows (every column, every row) before
  // any server touches it — not merely that the copy statements returned.
  assert.deepEqual(
    await readRefreshTokens(target, studentId),
    sourceRows,
    "refresh_tokens rows were not applied identically on the target",
  );

  // 4. Sequence state (the sync-sequences.mjs step): the target's next generated id must not
  // collide with a carried row, and must be at least the source's own next id.
  const sourceNext = await nextAutoIncrement(source);
  const maxCarriedId = Math.max(...sourceRows.map((row) => Number(row.id)));
  const desiredNext = Math.max(sourceNext, maxCarriedId + 1, await nextAutoIncrement(target));
  assert.ok(Number.isSafeInteger(desiredNext) && desiredNext > 0);
  // DDL takes no placeholders; desiredNext is a verified integer.
  await target.query(`ALTER TABLE \`refresh_tokens\` AUTO_INCREMENT = ${desiredNext}`);
  assert.ok(await nextAutoIncrement(target) > maxCarriedId, "target AUTO_INCREMENT must be past every carried id");

  // 5. Point a freshly spawned server at B (the promoted target) and refresh using the token
  // issued against A before the cutover.
  serverB = await spawnServer(targetDbName!, PORT_B);
  const refreshRes = await fetch(`http://localhost:${PORT_B}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const refreshBodyText = await refreshRes.text();
  assert.equal(refreshRes.status, 200, `refresh against the target failed: ${refreshBodyText}`);
  const refreshBody = JSON.parse(refreshBodyText) as { refreshToken?: string; token?: string };
  assert.ok(refreshBody.token, "refresh response must include a new access token");
  assert.ok(refreshBody.refreshToken, "refresh response must include a rotated refresh token");
  assert.notEqual(
    refreshBody.refreshToken,
    refreshToken,
    "refresh must rotate the token, not return the same one",
  );

  // 6. The old, pre-cutover token must now be rejected (rotation/replay protection still holds
  // on the promoted target, not just on the original writer).
  const replayRes = await fetch(`http://localhost:${PORT_B}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  assert.equal(replayRes.status, 401, "the rotated-out original refresh token must be rejected");
});

/**
 * Proves a refresh token issued before a seasonal cutover survives the actual replication +
 * promotion path (RUNBOOK-SEASON-END.md), not just a manual row copy between two databases.
 *
 * "A refresh token survives cutover" is a claim about the whole pipeline: real logical
 * replication landing the row on the subscriber, the WAL barrier proving that landing is
 * applied (not just received), and the app then serving `/api/auth/refresh` against the
 * promoted target — not about whether a hand-written INSERT can reproduce a row shape. This
 * test drives `ops/vps/replication/local-test/docker-compose.yml`'s pg-a/pg-b pair exactly the
 * way `RUNBOOK-SEASON-END.md` describes: login against pg-a, replicate, prove the barrier
 * applied, then point a freshly spawned server process at pg-b and refresh from there.
 *
 * Excluded from `npm test` (see tests/e2e/smoke.e2e.ts's own note) — this needs Docker, a
 * schema push, a seed, and two spawned server processes, so a developer opts in explicitly:
 *
 *   npm run test:e2e:refresh-continuity
 *
 * Disposable/local only: pg-a and pg-b are throwaway Docker Postgres containers on ephemeral
 * ports, never the AD Sistem production database, never Aiven, never pg-tapiz-dev.
 */
import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import path from "node:path";
import pg from "pg";

const REPL_DIR = path.resolve(import.meta.dirname, "../../ops/vps/replication");
const LOCAL_TEST_DIR = path.join(REPL_DIR, "local-test");
const API_DIR = path.resolve(import.meta.dirname, "../..");

const PG_A_URL = "postgres://tapiz_repl_test:tapiz_repl_test@localhost:15500/tapiz_repl_test";
const PG_B_URL = "postgres://tapiz_repl_test:tapiz_repl_test@localhost:15501/tapiz_repl_test";

const JWT_SECRET = "e2e-refresh-continuity-jwt-secret";
const JWT_REFRESH_SECRET = "e2e-refresh-continuity-jwt-refresh-secret";
const DEMO_PASSWORD = "DemoLozinka123!";
const DEMO_EMAIL = "student01@demo.tapiz.local";

const PORT_A = 33101;
const PORT_B = 33102;

function runDockerCompose(...args: string[]): void {
  execFileSync("docker", ["compose", "-f", "docker-compose.yml", ...args], {
    cwd: LOCAL_TEST_DIR,
    stdio: "inherit",
  });
}

function pushSchemaAndSeed(dbUrl: URL): void {
  const env = {
    ...process.env,
    DB_HOST: dbUrl.hostname,
    DB_PORT: dbUrl.port,
    DB_USER: dbUrl.username,
    DB_PASSWORD: dbUrl.password,
    DB_NAME: dbUrl.pathname.slice(1),
    DB_SSL: "false",
  };
  execFileSync("npx", ["drizzle-kit", "push", "--force"], { cwd: API_DIR, env, stdio: "inherit" });
  execFileSync("npx", ["tsx", "scripts/seed-demo.ts"], {
    cwd: API_DIR,
    env: { ...env, SEED_STUDENT_COUNT: "24" },
    stdio: "inherit",
  });
}

function spawnServer(dbUrl: URL, port: number): Promise<ChildProcess> {
  const env = {
    ...process.env,
    DB_HOST: dbUrl.hostname,
    DB_PORT: dbUrl.port,
    DB_USER: dbUrl.username,
    DB_PASSWORD: dbUrl.password,
    DB_NAME: dbUrl.pathname.slice(1),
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
  };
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

let serverA: ChildProcess | undefined;
let serverB: ChildProcess | undefined;
let refreshToken: string;

before(async () => {
  runDockerCompose("up", "-d", "--wait");
  pushSchemaAndSeed(new URL(PG_A_URL));
  pushSchemaAndSeed(new URL(PG_B_URL));
}, { timeout: 120_000 });

after(async () => {
  if (serverA) await stopServer(serverA);
  if (serverB) await stopServer(serverB);
  runDockerCompose("down", "-v", "--remove-orphans");
});

test("refresh token issued before promotion is honored after promotion to the replicated target", async () => {
  // 1. Login against pg-a (the pre-cutover writer) and capture a real refresh token.
  serverA = await spawnServer(new URL(PG_A_URL), PORT_A);
  const loginRes = await fetch(`http://localhost:${PORT_A}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  const loginBodyText = await loginRes.text();
  assert.equal(loginRes.status, 200, `login against pg-a failed: ${loginBodyText}`);
  const loginBody = JSON.parse(loginBodyText) as { refreshToken?: string; token?: string };
  assert.ok(loginBody.refreshToken, "login response must include a refreshToken");
  refreshToken = loginBody.refreshToken!;

  await stopServer(serverA);
  serverA = undefined;

  // 2. Set up publication/subscription and let the refresh_tokens row replicate — this is the
  // real RUNBOOK-SEASON-END.md path, not a manual row copy.
  const pubClient = new pg.Client({ connectionString: PG_A_URL });
  const subClient = new pg.Client({ connectionString: PG_B_URL });
  await pubClient.connect();
  await subClient.connect();
  try {
    // Publish only refresh_tokens, not the full ~130-table schema or even `students` — a
    // `FOR ALL TABLES` initial sync (one tablesync worker copying tables serially) took over
    // 90s against this environment's near-empty tables for no benefit to what this test proves.
    // `students` is deliberately excluded: both pg-a and pg-b were seeded independently and
    // already have identical student rows (including id=1), so including it in the publication
    // makes its tablesync worker's initial COPY fail on a real, expected PK collision — that is
    // not a bug, it is exactly why a real cutover always dumps/restores once from a single
    // source (RUNBOOK-SEASON-START.md) rather than seeding both sides and replicating on top.
    // The real ops/vps/replication toolkit and RUNBOOK-SEASON-END.md correctly use
    // `FOR ALL TABLES` for a real cutover (every table must move); this test only needs to
    // prove the login+refresh path specifically, which depends only on refresh_tokens.
    await pubClient.query("DROP PUBLICATION IF EXISTS e2e_refresh_publication");
    await pubClient.query("CREATE PUBLICATION e2e_refresh_publication FOR TABLE refresh_tokens");
    await subClient.query("DROP SUBSCRIPTION IF EXISTS e2e_refresh_subscription");
    await subClient.query(`
      CREATE SUBSCRIPTION e2e_refresh_subscription
      CONNECTION 'postgres://tapiz_repl_test:tapiz_repl_test@pg-a:5432/tapiz_repl_test'
      PUBLICATION e2e_refresh_publication
    `);

    // 3. Barrier: prove replication actually applied the login's writes (students table
    // password/session state plus the refresh_tokens row) before touching pg-b at all —
    // exactly the ordering RUNBOOK-SEASON-END.md requires (see also the ordering bug this same
    // ordering caught in ops/vps/replication/local-test/run.sh).
    // Both the apply worker's WAL position AND every table's tablesync state must be checked —
    // latest_end_lsn can advance past the barrier while a table with pre-existing rows (like
    // refresh_tokens, written before this subscription existed) is still mid-initial-copy
    // (srsubstate 'i'/'d', not yet 'r'/'s'). This exact gap was caught by an earlier version of
    // this test: the barrier reported "applied" while refresh_tokens had not synced at all. See
    // ops/vps/replication/wait-for-barrier.mjs, which has the same fix.
    const { rows: [{ barrier }] } = await pubClient.query<{ barrier: string }>(
      "SELECT pg_current_wal_lsn() AS barrier",
    );
    const deadline = Date.now() + 30_000;
    let applied = false;
    while (Date.now() < deadline) {
      // pg_lsn is hex-segmented text ("16/B000000") — comparing it as a JS string is unsafe
      // (lexicographic order does not match numeric LSN order). pg_wal_lsn_diff compares in
      // Postgres instead; see the same fix in ops/vps/replication/wait-for-barrier.mjs.
      const { rows } = await subClient.query<{ latest_end_lsn: string | null }>(
        `SELECT latest_end_lsn FROM pg_stat_subscription
         WHERE latest_end_lsn IS NOT NULL AND pg_wal_lsn_diff(latest_end_lsn, $1::pg_lsn) >= 0`,
        [barrier],
      );
      const { rows: relRows } = await subClient.query<{ srsubstate: string }>(
        "SELECT srsubstate FROM pg_subscription_rel",
      );
      const lsnApplied = rows.length > 0;
      const allTablesSynced = relRows.length > 0 && relRows.every((r) => r.srsubstate === "r" || r.srsubstate === "s");
      if (lsnApplied && allTablesSynced) {
        applied = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    assert.ok(applied, "WAL barrier was not confirmed applied on the subscriber in time");

    // 4. Promotion: tear down the subscription (matches the runbook — sync-sequences/writes on
    // the target only happen after teardown) before pointing the app at pg-b.
    await subClient.query("DROP SUBSCRIPTION e2e_refresh_subscription");
    await pubClient.query("DROP PUBLICATION e2e_refresh_publication");
  } finally {
    await pubClient.end();
    await subClient.end();
  }

  // 4b. sync-sequences.mjs, exactly as RUNBOOK-SEASON-END.md step 6 requires. Skipping this
  // caused the very failure this test now checks for: pg-b's refresh_tokens_id_seq was still at
  // its own independent seed's low starting value while pg-a's replicated rows already occupy
  // those ids, so the very next insert on the promoted target collided on the primary key.
  execFileSync(
    "node",
    [
      path.join(REPL_DIR, "sync-sequences.mjs"),
      `--source=${PG_A_URL}`,
      `--target=${PG_B_URL}`,
      "--apply",
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );

  // 5. Point a freshly spawned server at pg-b (the promoted target) and refresh using the
  // token issued against pg-a before the cutover.
  serverB = await spawnServer(new URL(PG_B_URL), PORT_B);
  const refreshRes = await fetch(`http://localhost:${PORT_B}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const refreshBodyText = await refreshRes.text();
  assert.equal(refreshRes.status, 200, `refresh against pg-b failed: ${refreshBodyText}`);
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
}, { timeout: 120_000 });

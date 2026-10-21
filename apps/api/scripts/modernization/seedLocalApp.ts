import { readFile, writeFile } from "node:fs/promises";
import Redis from "ioredis";
import { resolve } from "node:path";
import { escape } from "mysql2";
import { verifyFormulas } from "./formulaVerification";
import { ensureLocalAppDatabase, LOCAL_APP_MARKER, LOCAL_MARKER, openLocalMysqlTarget, type LocalMysqlTarget } from "./localMysqlTarget";
import { compareRows } from "./rowCodec";
import { compileRuntimeMigrationSql, DRIZZLE_MIGRATIONS_TABLE, runtimeTableNames } from "./runtimeSchema";
import { buildInsertStatements, gradeSnapshot, readTarget } from "./selectiveCopy";
import { loadSourceInventory } from "./sourceInventory";

/**
 * Seeds the local runtime database `tapiz_app` from the verified local snapshot `tapiz_local`.
 * Never opens a production connection: refreshing `tapiz_local` from production is the separate,
 * explicit `selectiveCopy.ts` step. Re-running with `--reset` rebuilds `tapiz_app` from scratch.
 */
let stage = "arguments";

async function resetApp(app: LocalMysqlTarget): Promise<void> {
  const tables = (await app.rows("SELECT JSON_OBJECT('name',table_name) FROM information_schema.tables WHERE table_schema=DATABASE();"))
    .map(row => String(row.name));
  if (!tables.length) return;
  const allowed = new Set([...runtimeTableNames(), DRIZZLE_MIGRATIONS_TABLE, "_tapiz_local_migration"]);
  if (tables.some(name => !allowed.has(name)) || !tables.includes("_tapiz_local_migration")) {
    throw new Error("Local app reset refused: unknown or unmarked tables.");
  }
  const markers = await app.rows("SELECT JSON_OBJECT('id',id,'marker',marker) FROM `_tapiz_local_migration`;");
  if (markers.length !== 1 || markers[0].marker !== LOCAL_APP_MARKER) throw new Error("Local app reset refused: marker mismatch.");
  // Every table was proven to belong to the marked local runtime schema; FK checks are off only for
  // this session because the 126-table graph has no simple child-first order.
  await app.run(["SET SESSION foreign_key_checks = 0;", ...tables.map(name => `DROP TABLE \`${name}\`;`), "SET SESSION foreign_key_checks = 1;"].join("\n"));
}

/**
 * The rebuilt database reuses the same ids (sessions 1, 2, ...), so cache entries and write-behind
 * buffers left in the local Valkey from the previous tapiz_app would attach to the new rows: stale
 * dedup keys answer "already recorded" and old pending scans flush into a new session with a
 * colliding id. Clears only the local API's own key prefix, on a loopback Valkey.
 */
async function clearLocalCache(): Promise<number> {
  const env = Object.fromEntries((await readFile(resolve(__dirname, "../../../../ops/local-mysql/api.env"), "utf8"))
    .split("\n").map(line => /^([A-Z_]+)=(.*)$/.exec(line)).filter((m): m is RegExpExecArray => m !== null).map(m => [m[1], m[2]]));
  const url = new URL(env.VALKEY_URL);
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || env.TAPIZ_LOCAL_STACK !== "tapiz-mysql-local" || !env.CACHE_PREFIX) {
    throw new Error("Refusing to clear a non-local cache.");
  }
  const client = new Redis(env.VALKEY_URL, { lazyConnect: true, maxRetriesPerRequest: 2 });
  await client.connect();
  let removed = 0;
  try {
    for await (const keys of client.scanStream({ match: `${env.CACHE_PREFIX}:*`, count: 500 }) as AsyncIterable<string[]>) {
      if (keys.length) removed += await client.del(...keys);
    }
  } finally {
    client.disconnect();
  }
  return removed;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const reportPath = args.includes("--report") ? args[args.indexOf("--report") + 1] : undefined;
  stage = "snapshot-identity";
  const snapshotDb = await openLocalMysqlTarget("tapiz_local");
  const [marker] = await snapshotDb.rows("SELECT JSON_OBJECT('marker',marker,'state',state) FROM `_tapiz_local_migration`;");
  if (marker?.marker !== LOCAL_MARKER || marker.state !== "verified") {
    throw new Error("tapiz_local does not hold a verified snapshot. Run selectiveCopy.ts first.");
  }
  stage = "app-identity";
  await ensureLocalAppDatabase();
  const app = await openLocalMysqlTarget("tapiz_app");
  if (args.includes("--reset")) { stage = "app-reset"; await resetApp(app); }
  const [count] = await app.rows("SELECT JSON_OBJECT('count',count(*)) FROM information_schema.tables WHERE table_schema=DATABASE();");
  if (count?.count !== 0) throw new Error("tapiz_app is not empty. Re-run with --reset to rebuild it.");

  stage = "read-snapshot";
  const snapshot = await readTarget(snapshotDb);
  stage = "prepare-inserts";
  const inserts = buildInsertStatements(snapshot, "mysql", "seeded");
  stage = "apply-runtime-migrations";
  await app.run(`CREATE TABLE \`_tapiz_local_migration\` (id INT PRIMARY KEY, marker VARCHAR(64) NOT NULL, state VARCHAR(24) NOT NULL);
    INSERT INTO \`_tapiz_local_migration\` VALUES (1,${escape(LOCAL_APP_MARKER)},'initialized');\n${compileRuntimeMigrationSql()}`);
  stage = "insert-snapshot";
  await app.run(inserts);
  stage = "verify";
  const seeded = await readTarget(app);
  const tables = loadSourceInventory().tables.filter(table => table.disposition === "migrate");
  const comparisons = tables.map(table => compareRows(table, snapshot[table.name], seeded[table.name], "mysql"));
  const formulas = await verifyFormulas(gradeSnapshot(snapshot), gradeSnapshot(seeded));
  const verified = comparisons.every(table => table.matches) && formulas.matches && formulas.sourceInvalidReferences === 0;
  const report = {
    capturedAt: new Date().toISOString(), source: "tapiz_local (verified snapshot)", target: "tapiz_app (runtime migrations)",
    productionConnection: false, comparisons, formulas, verified, applicationReady: verified,
  };
  if (verified) await app.run("UPDATE `_tapiz_local_migration` SET state='verified' WHERE id=1;");
  stage = "clear-local-cache";
  const cacheKeysRemoved = await clearLocalCache();
  if (reportPath) await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  process.stdout.write(JSON.stringify({ verified, tables: comparisons.length, formulas: { matches: formulas.matches }, cacheKeysRemoved }) + "\n");
  if (!verified) process.exitCode = 1;
}

if (require.main === module) main().catch(() => {
  // Snapshot rows, SQL and DB errors may contain personal data: report the stage only.
  process.stderr.write(`Local app seed failed at ${stage} (details redacted). tapiz_local is unchanged.\n`);
  process.exitCode = 1;
});

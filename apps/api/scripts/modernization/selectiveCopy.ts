import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { escape } from "mysql2";
import { loadSourceInventory } from "./sourceInventory";
import { compileCoreMysqlDdl, coreTableOrder } from "./coreMysqlDdl";
import { assertEmptyTarget, LOCAL_MARKER, openLocalMysqlTarget, type LocalMysqlTarget } from "./localMysqlTarget";
import { compareRows, prepareMysqlValue, type RowBackend } from "./rowCodec";
import { readSourceSnapshot, type SnapshotRows } from "./sourceSnapshot";
import { parseSafeJson } from "./rowCodec";
import { verifyFormulas, type GradeSnapshot } from "./formulaVerification";

const quote = (name: string): string => `\`${name.replaceAll("`", "``")}\``;
let stage = "arguments";
const literal = (value: unknown): string => {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return escape(value);
  throw new Error("Unsupported prepared MySQL literal.");
};

function sortedLicenses(rows: Array<Record<string, unknown>>) {
  const pending = [...rows], ready = new Set<unknown>(), ordered: Array<Record<string, unknown>> = [];
  while (pending.length) {
    const index = pending.findIndex(row => row.supersedes_license_id === null || row.supersedes_license_id === row.id || ready.has(row.supersedes_license_id));
    if (index < 0) throw new Error("License lineage cycle or reference outside approved subset.");
    const [row] = pending.splice(index, 1); ordered.push(row); ready.add(row.id);
  }
  return ordered;
}

export function buildInsertStatements(snapshot: SnapshotRows, backend: RowBackend = "postgres", markerState = "copied"): string {
  const tables = new Map(loadSourceInventory().tables.filter(table => table.disposition === "migrate").map(table => [table.name, table]));
  const statements = ["SET time_zone = '+00:00';", "START TRANSACTION;"];
  for (const name of coreTableOrder()) {
    const table = tables.get(name);
    if (!table || !snapshot[name]) throw new Error("Missing approved table from snapshot.");
    const rows = name === "licenses" ? sortedLicenses(snapshot[name]) : snapshot[name];
    for (const row of rows) {
      for (const column of table.columns) {
        const value = row[column.name];
        if (["faculty_managers", "super_admins"].includes(name) && column.name === "email" && typeof value === "string" && [...value].length > 320) throw new Error("Email exceeds reviewed target bound.");
        if (name === "webauthn_credentials" && column.name === "credential_id" && (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,768}$/.test(value))) throw new Error("Credential ID exceeds reviewed target representation.");
      }
    }
    for (let offset = 0; offset < rows.length; offset += 100) {
      const values = rows.slice(offset, offset + 100).map(row => `(${table.columns.map(column => literal(prepareMysqlValue(column, row[column.name], backend))).join(",")})`);
      statements.push(`INSERT INTO ${quote(name)} (${table.columns.map(column => quote(column.name)).join(",")}) VALUES ${values.join(",")};`);
    }
  }
  statements.push(`UPDATE \`_tapiz_local_migration\` SET state=${escape(markerState)} WHERE id=1;`, "COMMIT;");
  return statements.join("\n");
}

export async function readTarget(target: LocalMysqlTarget): Promise<SnapshotRows> {
  const rows: SnapshotRows = {};
  for (const table of loadSourceInventory().tables.filter(table => table.disposition === "migrate")) {
    const fields = table.columns.flatMap(column => {
      const name = quote(column.name);
      const value = column.type.startsWith("timestamp") ? `DATE_FORMAT(${name},'%Y-%m-%d %H:%i:%s.%f')`
        : ["bigint", "jsonb"].includes(column.type) ? `CAST(${name} AS CHAR)` : name;
      return [escape(column.name), value];
    });
    rows[table.name] = await target.rows(`SELECT JSON_OBJECT(${fields.join(",")}) FROM ${quote(table.name)} ORDER BY id;`);
    for (const row of rows[table.name]) for (const column of table.columns.filter(column => column.type === "jsonb")) {
      if (row[column.name] !== null) row[column.name] = parseSafeJson(String(row[column.name]));
    }
  }
  return rows;
}

export function gradeSnapshot(rows: SnapshotRows): GradeSnapshot {
  return { score_sheets: rows.score_sheets, score_columns: rows.score_columns, score_rows: rows.score_rows, score_cells: rows.score_cells };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const source = args[args.indexOf("--source-env") + 1], reportPath = args[args.indexOf("--report") + 1];
  if (!args.includes("--source-env") || !args.includes("--report") || !source || !reportPath) throw new Error("Explicit source environment and new report path are required.");
  stage = "target-identity";
  const target = await openLocalMysqlTarget();
  await assertEmptyTarget(target);
  // Fully read and validate a bounded source snapshot before initializing the empty local target.
  stage = "source-snapshot-validation";
  const snapshot = await readSourceSnapshot(resolve(source), args.includes("--allow-privileged-readonly"));
  stage = "prepare-inserts";
  const inserts = buildInsertStatements(snapshot);
  stage = "initialize-local-schema";
  await target.run(`CREATE TABLE \`_tapiz_local_migration\` (id INT PRIMARY KEY, marker VARCHAR(64) NOT NULL, state VARCHAR(24) NOT NULL);
    INSERT INTO \`_tapiz_local_migration\` VALUES (1,${escape(LOCAL_MARKER)},'initialized');\n${compileCoreMysqlDdl()}`);
  stage = "insert-local-snapshot";
  await target.run(inserts);
  stage = "read-local-snapshot";
  const copied = await readTarget(target);
  const tables = loadSourceInventory().tables.filter(table => table.disposition === "migrate");
  stage = "verify-content-and-formulas";
  const comparisons = tables.map(table => compareRows(table, snapshot[table.name], copied[table.name]));
  const formulas = await verifyFormulas(gradeSnapshot(snapshot), gradeSnapshot(copied));
  const verified = comparisons.every(table => table.matches) && formulas.matches && formulas.sourceInvalidReferences === 0;
  const report = {
    capturedAt: new Date().toISOString(), target: LOCAL_MARKER, sourceReadOnly: true,
    sourceSnapshot: "one REPEATABLE READ READ ONLY transaction, single connection; source session closed before target writes",
    selectiveLicenseScope: "institution-linked licenses plus explicitly approved minimal supersedes FK ancestor chain", comparisons, formulas,
    verified, applicationReady: false, sourceModified: false,
  };
  stage = "write-new-report";
  await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  if (verified) await target.run("UPDATE `_tapiz_local_migration` SET state='verified' WHERE id=1;");
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (!verified) process.exitCode = 1;
}

if (require.main === module) main().catch(() => {
  // Never reveal source records, SQL, DB exceptions or credentials in the report.
  process.stderr.write(`Selective local copy failed at ${stage} (details redacted). Source unchanged; target may require guarded local reset.\n`);
  process.exitCode = 1;
});

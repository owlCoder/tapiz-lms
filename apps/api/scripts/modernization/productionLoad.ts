import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import mysql from "mysql2/promise";
import { z } from "zod";
import { readSourceSnapshot } from "./sourceSnapshot";
import { buildInsertStatements, gradeSnapshot, readTarget } from "./selectiveCopy";
import { compileRuntimeMigrationSql, DRIZZLE_MIGRATIONS_TABLE, runtimeTableNames } from "./runtimeSchema";
import { loadSourceInventory } from "./sourceInventory";
import { compareRows } from "./rowCodec";
import { verifyFormulas } from "./formulaVerification";

/**
 * Loads the verified copy scope (the `migrate` tables of the schema inventory) from the read-only
 * PostgreSQL production snapshot into the production MySQL database, then compares every row and
 * every evaluated formula. Used for the 2026-10-21 load; see docs/modernization/CUTOVER.md.
 *
 *   npx tsx apps/api/scripts/modernization/productionLoad.ts \
 *     --source-env /private/source.env --target-env /private/target.env \
 *     --report /private/new-report.json [--reset] [--assign-students-to 1:1]
 *
 * The target must be empty. `--reset` first drops the LMS runtime tables and nothing else: any
 * table the reviewed migrations do not create stops the run. `--assign-students-to U:F` sets every
 * student's universityId/facultyId (the owner's 2026-10-21 decision); the comparison then checks
 * the copy against that intended value.
 */
const targetEnv = z.object({
  TARGET_MYSQL_HOST: z.string().min(1),
  TARGET_MYSQL_PORT: z.coerce.number().int().min(1).max(65535),
  TARGET_MYSQL_USER: z.string().min(1),
  TARGET_MYSQL_PASSWORD: z.string().min(1),
  TARGET_MYSQL_DATABASE: z.string().min(1),
  TARGET_MYSQL_CA_FILE: z.string().min(1),
});

function privateEnv<T>(path: string, schema: z.ZodType<T>): T {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || (stat.mode & 0o077) !== 0) throw new Error("Env file must be a regular private file (chmod 600).");
  const parsed = schema.safeParse(parse(readFileSync(path)));
  if (!parsed.success) throw new Error("Missing or invalid target configuration (values omitted).");
  return parsed.data;
}

function argument(args: string[], name: string): string | undefined {
  return args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
}

let stage = "arguments";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sourcePath = argument(args, "--source-env"), targetPath = argument(args, "--target-env"), reportPath = argument(args, "--report");
  if (!sourcePath || !targetPath || !reportPath) throw new Error("--source-env, --target-env and --report are required.");
  const assign = argument(args, "--assign-students-to")?.match(/^(\d+):(\d+)$/);
  const env = privateEnv(resolve(targetPath), targetEnv);

  stage = "source-snapshot";
  const snapshot = await readSourceSnapshot(resolve(sourcePath), true);
  let reassigned = 0;
  if (assign) {
    const [universityId, facultyId] = [Number(assign[1]), Number(assign[2])];
    if (!snapshot.faculties.some((row) => Number(row.id) === facultyId && Number(row.university_id) === universityId)) {
      throw new Error("The assigned faculty does not belong to the assigned university in the source.");
    }
    for (const student of snapshot.students) {
      if (Number(student.universityId) !== universityId || Number(student.facultyId) !== facultyId) reassigned++;
      student.universityId = universityId;
      student.facultyId = facultyId;
    }
  }
  stage = "prepare-inserts";
  // The production database carries no local rehearsal marker table.
  const inserts = buildInsertStatements(snapshot).split("\n").filter((line) => !line.includes("_tapiz_local_migration")).join("\n");

  stage = "target-identity";
  const db = await mysql.createConnection({
    host: env.TARGET_MYSQL_HOST, port: env.TARGET_MYSQL_PORT, user: env.TARGET_MYSQL_USER,
    password: env.TARGET_MYSQL_PASSWORD, database: env.TARGET_MYSQL_DATABASE,
    ssl: { ca: readFileSync(resolve(env.TARGET_MYSQL_CA_FILE), "utf8"), rejectUnauthorized: true },
    multipleStatements: true, timezone: "Z", dateStrings: true, supportBigNumbers: true, bigNumberStrings: true,
  });
  try {
    await db.query("SET time_zone = '+00:00'");
    const [[identity]] = await db.query("SELECT DATABASE() AS name, VERSION() AS version") as unknown as [[{ name: string; version: string }]];
    if (identity.name !== env.TARGET_MYSQL_DATABASE || !identity.version.startsWith("8.4.")) throw new Error("Unexpected target identity.");

    const [tables] = await db.query("SELECT table_name AS n FROM information_schema.tables WHERE table_schema = DATABASE()") as unknown as [Array<{ n: string }>];
    if (tables.length) {
      if (!args.includes("--reset")) throw new Error("Target is not empty. Re-run with --reset to rebuild the LMS tables.");
      stage = "reset";
      const allowed = new Set([...runtimeTableNames(), DRIZZLE_MIGRATIONS_TABLE]);
      if (tables.some(({ n }) => !allowed.has(n))) throw new Error("Reset refused: the target holds tables the LMS migrations do not create.");
      await db.query(["SET SESSION foreign_key_checks = 0;", ...tables.map(({ n }) => `DROP TABLE \`${n}\`;`), "SET SESSION foreign_key_checks = 1;"].join("\n"));
    }

    stage = "migrations";
    await db.query(compileRuntimeMigrationSql());
    stage = "insert";
    await db.query(inserts);

    stage = "verify";
    const target = {
      run: async (sql: string) => { await db.query(sql); return ""; },
      rows: async (sql: string) => {
        const [rows] = await db.query(sql) as unknown as [Array<Record<string, unknown>>];
        return rows.map((row) => {
          const value = Object.values(row)[0];
          return (typeof value === "string" ? JSON.parse(value) : value) as Record<string, unknown>;
        });
      },
    };
    const copied = await readTarget(target);
    const comparisons = loadSourceInventory().tables.filter((table) => table.disposition === "migrate")
      .map((table) => compareRows(table, snapshot[table.name], copied[table.name]));
    const formulas = await verifyFormulas(gradeSnapshot(snapshot), gradeSnapshot(copied));
    const verified = comparisons.every((table) => table.matches) && formulas.matches && formulas.sourceInvalidReferences === 0;
    const report = {
      capturedAt: new Date().toISOString(), source: "PostgreSQL production, one REPEATABLE READ READ ONLY snapshot",
      target: `${env.TARGET_MYSQL_HOST}/${env.TARGET_MYSQL_DATABASE}`, studentsReassigned: reassigned,
      comparisons, formulas: { matches: formulas.matches, sourceInvalidReferences: formulas.sourceInvalidReferences },
      verified, sourceModified: false,
    };
    stage = "write-report";
    writeFileSync(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    process.stdout.write(JSON.stringify({ verified, tables: comparisons.length, studentsReassigned: reassigned }) + "\n");
    if (!verified) process.exitCode = 1;
  } finally {
    await db.end();
  }
}

if (require.main === module) main().catch(() => {
  // Row values, SQL and driver errors may contain personal data: report the stage only.
  process.stderr.write(`Production load failed at ${stage} (details redacted). The PostgreSQL source is unchanged.\n`);
  process.exitCode = 1;
});

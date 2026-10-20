import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readMigrationFiles } from "drizzle-orm/migrator";

/** Versioned runtime migrations reviewed in apps/api/drizzle. */
export const RUNTIME_MIGRATIONS_FOLDER = resolve(__dirname, "../../drizzle");
export const DRIZZLE_MIGRATIONS_TABLE = "__drizzle_migrations";

/**
 * Compile the reviewed Drizzle migrations into one script for the guarded local mysql client.
 * The bookkeeping rows use Drizzle's own hash/timestamp, so a later `drizzle-kit migrate` or
 * `migrate()` against this database recognises them as applied and runs only newer files.
 */
export function compileRuntimeMigrationSql(folder = RUNTIME_MIGRATIONS_FOLDER): string {
  const migrations = readMigrationFiles({ migrationsFolder: folder });
  if (migrations.length === 0) throw new Error("No reviewed runtime migrations found.");
  const statements = [
    `CREATE TABLE \`${DRIZZLE_MIGRATIONS_TABLE}\` (id SERIAL PRIMARY KEY, hash TEXT NOT NULL, created_at BIGINT);`,
  ];
  for (const migration of migrations) {
    for (const statement of migration.sql) {
      const trimmed = statement.trim();
      if (trimmed) statements.push(trimmed.endsWith(";") ? trimmed : `${trimmed};`);
    }
    if (!/^[a-f0-9]{64}$/.test(migration.hash) || !Number.isSafeInteger(migration.folderMillis)) {
      throw new Error("Unexpected Drizzle migration metadata.");
    }
    statements.push(`INSERT INTO \`${DRIZZLE_MIGRATIONS_TABLE}\` (hash, created_at) VALUES ('${migration.hash}', ${migration.folderMillis});`);
  }
  return statements.join("\n");
}

/** Every table the reviewed migrations create, used to bound the guarded local reset. */
export function runtimeTableNames(folder = RUNTIME_MIGRATIONS_FOLDER): string[] {
  const journal = JSON.parse(readFileSync(resolve(folder, "meta/_journal.json"), "utf8")) as { entries: Array<{ tag: string }> };
  const names = new Set<string>();
  for (const entry of journal.entries) {
    const sqlText = readFileSync(resolve(folder, `${entry.tag}.sql`), "utf8");
    for (const match of sqlText.matchAll(/CREATE TABLE `([^`]+)`/g)) names.add(match[1]);
  }
  return [...names];
}

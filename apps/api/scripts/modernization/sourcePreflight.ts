import { readFileSync, lstatSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import { Client, type ClientConfig } from "pg";
import { z } from "zod";
import { buildSchemaInventory } from "./schemaInventory";

const sourceEnv = z.object({
  SOURCE_PG_HOST: z.string().min(1),
  SOURCE_PG_PORT: z.coerce.number().int().min(1).max(65535),
  SOURCE_PG_USER: z.string().min(1),
  SOURCE_PG_PASSWORD: z.string().min(1),
  SOURCE_PG_DATABASE: z.string().min(1),
  SOURCE_PG_EXPECTED_DATABASE: z.string().min(1),
  SOURCE_PG_EXPECTED_USER: z.string().min(1),
  SOURCE_PG_CA_FILE: z.string().optional(),
});

/** No app imports, dotenv/config, connection URL, fallback or target write connection. */
export function readSourceConfig(path: string): ClientConfig {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || (stat.mode & 0o077) !== 0) {
    throw new Error("Source environment must be a regular private file (chmod 600).");
  }
  if (process.getuid && stat.uid !== process.getuid()) throw new Error("Source environment owner mismatch.");
  const parsed = sourceEnv.safeParse(parse(readFileSync(path)));
  if (!parsed.success) throw new Error("Missing or invalid SOURCE_PG_* configuration (values omitted).");
  const env = parsed.data;
  if (env.SOURCE_PG_DATABASE !== env.SOURCE_PG_EXPECTED_DATABASE || env.SOURCE_PG_USER !== env.SOURCE_PG_EXPECTED_USER) {
    throw new Error("Configured source identity differs from expected identity.");
  }
  return {
    host: env.SOURCE_PG_HOST, port: env.SOURCE_PG_PORT,
    user: env.SOURCE_PG_USER, password: env.SOURCE_PG_PASSWORD, database: env.SOURCE_PG_DATABASE,
    ssl: { rejectUnauthorized: true, ...(env.SOURCE_PG_CA_FILE ? { ca: readFileSync(resolve(env.SOURCE_PG_CA_FILE), "utf8") } : {}) },
    application_name: "tapiz-selective-migration-preflight",
    connectionTimeoutMillis: 5000, query_timeout: 5000,
    options: "-c default_transaction_read_only=on -c statement_timeout=5000 -c lock_timeout=1000 -c idle_in_transaction_session_timeout=10000",
  };
}

export interface MetadataClient {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

export interface SourcePreflightReport {
  metadataOnly: true;
  identityVerified: true;
  transactionReadOnly: true;
  privilegeMode: "select-only-role" | "privileged-role-readonly-override";
  writeCapableTables: number;
  privilegedRole: boolean;
  expectedTables: number;
  missingTables: string[];
  catalogTableCount: number;
  catalogOnlyTables: string[];
  copyReady: false;
}

export async function inspectSource(
  client: MetadataClient,
  expected: { database: string; user: string },
  allowPrivilegedReadOnly: boolean,
): Promise<SourcePreflightReport> {
  // One session, one short snapshot. Only catalog SELECTs follow; no source table contents.
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const identity = (await client.query(`SELECT current_database() AS database, current_user AS username,
      current_setting('transaction_read_only') AS readonly,
      current_setting('default_transaction_read_only') AS default_readonly`)).rows[0];
    if (!identity || identity.database !== expected.database || identity.username !== expected.user
      || identity.readonly !== "on" || identity.default_readonly !== "on") {
      throw new Error("Source identity or read-only verification failed.");
    }
    const roles = (await client.query(`WITH RECURSIVE reachable(oid) AS (
        SELECT oid FROM pg_roles WHERE rolname = current_user
        UNION SELECT m.roleid FROM pg_auth_members m JOIN reachable r ON m.member = r.oid
      ) SELECT coalesce(bool_or(rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls), false) AS privileged
        FROM pg_roles WHERE oid IN (SELECT oid FROM reachable)`)).rows[0];
    const privileges = (await client.query(`SELECT count(*)::int AS writable FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind IN ('r', 'p', 'v', 'm', 'f') AND n.nspname NOT IN ('pg_catalog', 'information_schema')
        AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%'
        AND (has_table_privilege(c.oid, 'INSERT') OR has_table_privilege(c.oid, 'UPDATE')
          OR has_table_privilege(c.oid, 'DELETE') OR has_table_privilege(c.oid, 'TRUNCATE')
          OR has_table_privilege(c.oid, 'TRIGGER') OR has_table_privilege(c.oid, 'REFERENCES'))`)).rows[0];
    const writeCapableTables = Number(privileges?.writable);
    if (!Number.isSafeInteger(writeCapableTables)) throw new Error("Source privilege verification failed.");
    const ddl = (await client.query(`SELECT (
        has_database_privilege(current_database(), 'CREATE')
        OR has_database_privilege(current_database(), 'TEMP')
        OR EXISTS (SELECT 1 FROM pg_namespace WHERE nspname NOT LIKE 'pg_%'
          AND nspname <> 'information_schema' AND has_schema_privilege(oid, 'CREATE'))
        OR EXISTS (SELECT 1 FROM pg_class WHERE relowner = (SELECT oid FROM pg_roles WHERE rolname = current_user)
          AND relnamespace NOT IN (SELECT oid FROM pg_namespace WHERE nspname IN ('pg_catalog', 'information_schema')))
        OR EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          WHERE c.relkind='S' AND n.nspname NOT LIKE 'pg_%'
          AND (has_sequence_privilege(c.oid, 'UPDATE') OR has_sequence_privilege(c.oid, 'USAGE')))
      ) AS ddl_capable`)).rows[0];
    const privilegedRole = roles?.privileged === true || ddl?.ddl_capable === true;
    const excessive = privilegedRole || writeCapableTables > 0;
    if (excessive && !allowPrivilegedReadOnly) {
      throw new Error("Source role has write/DDL privileges. A SELECT-only role or explicit authorized read-only override is required.");
    }
    const inventory = buildSchemaInventory();
    const expectedTables = inventory.tables.filter(table => table.disposition === "migrate");
    const catalog = (await client.query(`SELECT n.nspname AS schema, c.relname AS name
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE c.relkind IN ('r','p') AND n.nspname IN ('public','billing') ORDER BY 1,2`)).rows;
    const catalogNames = new Set(catalog.map(row => `${row.schema}.${row.name}`));
    const localNames = new Set(inventory.tables.map(table => `${table.schema}.${table.name}`));
    const missingTables = expectedTables.filter(table => !catalogNames.has(`${table.schema}.${table.name}`)).map(table => table.name);
    for (const table of expectedTables) {
      const permission = (await client.query("SELECT has_table_privilege(current_user, $1, 'SELECT') AS readable", [`${table.schema}.${table.name}`])).rows[0];
      if (permission?.readable !== true) throw new Error("Source is missing SELECT on an in-scope table.");
    }
    return {
      metadataOnly: true, identityVerified: true, transactionReadOnly: true,
      privilegeMode: excessive ? "privileged-role-readonly-override" : "select-only-role",
      writeCapableTables, privilegedRole, expectedTables: expectedTables.length,
      missingTables, catalogTableCount: catalog.length,
      catalogOnlyTables: [...catalogNames].filter(name => !localNames.has(name)),
      copyReady: false,
    };
  } finally {
    await client.query("ROLLBACK");
  }
}

async function main(): Promise<void> {
  const path = process.argv[process.argv.indexOf("--env") + 1];
  if (!process.argv.includes("--env") || !path) throw new Error("Usage: sourcePreflight.ts --env <private-file> [--allow-privileged-readonly]");
  const config = readSourceConfig(resolve(path));
  const client = new Client(config);
  try {
    await client.connect();
    const report = await inspectSource(client, { database: String(config.database), user: String(config.user) }, process.argv.includes("--allow-privileged-readonly"));
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } finally {
    await client.end();
  }
}

if (require.main === module) main().catch(() => {
  // pg errors can contain hostnames, SQL detail or credentials. Never echo the error object.
  process.stderr.write("Source preflight failed; identity, TLS, privileges or connectivity could not be verified. No source data copied.\n");
  process.exitCode = 1;
});

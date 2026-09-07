#!/usr/bin/env node
// Diffs schema between a source and target PostgreSQL connection. Logical
// replication does NOT replicate DDL — this is how a source-only ALTER TABLE
// (or any other schema drift) is caught before it silently breaks the
// subscriber's applied writes or a later promotion.
//
// Usage:
//   node schema-parity.mjs --source="postgres://..." --target="postgres://..." [--schema=public]
//
// Exit code 0 = parity. Exit code 1 = drift found (printed as a diff summary).
// This deliberately does not use raw `pg_dump --schema-only` diffing: different
// PostgreSQL minor/patch versions can emit cosmetically different DDL for the
// same logical schema, which would produce noisy false positives. Comparing
// structured catalog data instead avoids that.
import pg from "pg";

function parseArgs(argv) {
  const args = {};
  for (const arg of argv.slice(2)) {
    const match = /^--([^=]+)=(.*)$/.exec(arg);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

const args = parseArgs(process.argv);
const schemaName = args.schema ?? "public";

if (!args.source || !args.target) {
  console.error("Usage: schema-parity.mjs --source=<connection-string> --target=<connection-string> [--schema=public]");
  process.exit(1);
}

async function fetchCatalog(connectionString) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const [columns, indexes, constraints, sequences] = await Promise.all([
      client.query(`
        SELECT table_name, column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_schema = $1
        ORDER BY table_name, column_name
      `, [schemaName]),
      client.query(`
        SELECT tablename, indexname, indexdef
        FROM pg_indexes
        WHERE schemaname = $1
        ORDER BY tablename, indexname
      `, [schemaName]),
      client.query(`
        SELECT tc.table_name, tc.constraint_name, tc.constraint_type
        FROM information_schema.table_constraints tc
        WHERE tc.table_schema = $1
        ORDER BY tc.table_name, tc.constraint_name
      `, [schemaName]),
      client.query(`
        SELECT sequence_name
        FROM information_schema.sequences
        WHERE sequence_schema = $1
        ORDER BY sequence_name
      `, [schemaName]),
    ]);
    return {
      columns: columns.rows,
      indexes: indexes.rows,
      constraints: constraints.rows,
      sequences: sequences.rows,
    };
  } finally {
    await client.end();
  }
}

function diffLists(sourceList, targetList, keyFn, label) {
  const sourceKeys = new Set(sourceList.map(keyFn));
  const targetKeys = new Set(targetList.map(keyFn));
  const onlyInSource = [...sourceKeys].filter((k) => !targetKeys.has(k));
  const onlyInTarget = [...targetKeys].filter((k) => !sourceKeys.has(k));
  if (onlyInSource.length === 0 && onlyInTarget.length === 0) return null;
  return { label, onlyInSource, onlyInTarget };
}

const [source, target] = await Promise.all([fetchCatalog(args.source), fetchCatalog(args.target)]);

const diffs = [
  diffLists(source.columns, target.columns, (c) => `${c.table_name}.${c.column_name}:${c.data_type}:${c.is_nullable}:${c.column_default}`, "columns"),
  diffLists(source.indexes, target.indexes, (i) => `${i.tablename}.${i.indexname}`, "indexes"),
  diffLists(source.constraints, target.constraints, (c) => `${c.table_name}.${c.constraint_name}:${c.constraint_type}`, "constraints"),
  diffLists(source.sequences, target.sequences, (s) => s.sequence_name, "sequences"),
].filter(Boolean);

if (diffs.length === 0) {
  console.log(JSON.stringify({ status: "parity", schema: schemaName }, null, 2));
  process.exit(0);
}

console.error(JSON.stringify({ status: "drift", schema: schemaName, diffs }, null, 2));
process.exit(1);

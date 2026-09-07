#!/usr/bin/env node
// Copies real sequence state from source to target after a promotion/cutover.
// Logical replication does not carry sequence state — a subscriber's sequences
// stay wherever they were at snapshot/seed time, even as replicated rows keep
// arriving with higher IDs. Left alone, the target's next INSERT after
// promotion could collide with an already-replicated ID.
//
// This copies the SOURCE's actual last_value/is_called state (via setval),
// not an arbitrary MAX(id)+N guess — the goal is exact promotion state, not
// an arbitrary ID skip. It also sanity-checks BOTH sides against their
// respective owning table's MAX(id):
//   - source sequence vs source table MAX(id): catches a source that is
//     already inconsistent before it is ever trusted as the copy origin.
//   - resulting target sequence vs target table MAX(id): catches a promotion
//     run against stale/incomplete replication (the copied sequence value
//     would end up below rows that already replicated).
// Either mismatch fails loudly rather than silently applying an unsafe value.
//
// Usage:
//   node sync-sequences.mjs --source=<connection-string> --target=<connection-string> [--dry-run] [--apply]
//
// Exactly one of --dry-run / --apply must be passed. Skips system sequences.
// Fails on schema mismatch (a sequence present on one side but not the other).
import pg from "pg";

function parseArgs(argv) {
  const args = { dryRun: false, apply: false };
  for (const arg of argv.slice(2)) {
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--apply") args.apply = true;
    else {
      const match = /^--([^=]+)=(.*)$/.exec(arg);
      if (match) args[match[1]] = match[2];
    }
  }
  return args;
}

const args = parseArgs(process.argv);

if (!args.source || !args.target) {
  console.error("Usage: sync-sequences.mjs --source=<connection-string> --target=<connection-string> (--dry-run | --apply)");
  process.exit(1);
}
if (args.dryRun === args.apply) {
  console.error("Pass exactly one of --dry-run or --apply");
  process.exit(1);
}

// Finds every sequence owned by an application table column (excludes
// standalone/system sequences with no owning column), along with the table+
// column it's attached to so MAX(id) can be checked against it.
const OWNED_SEQUENCES_QUERY = `
  SELECT
    s.relname AS sequence_name,
    t.relname AS table_name,
    a.attname AS column_name
  FROM pg_class s
  JOIN pg_depend d ON d.objid = s.oid AND d.deptype = 'a'
  JOIN pg_class t ON t.oid = d.refobjid
  JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = d.refobjsubid
  JOIN pg_namespace n ON n.oid = s.relnamespace
  WHERE s.relkind = 'S' AND n.nspname = 'public'
  ORDER BY s.relname
`;

async function getOwnedSequences(client) {
  const { rows } = await client.query(OWNED_SEQUENCES_QUERY);
  return rows;
}

async function getSequenceState(client, sequenceName) {
  const { rows } = await client.query(
    `SELECT last_value, is_called FROM ${client.escapeIdentifier(sequenceName)}`,
  );
  return rows[0];
}

async function getMaxId(client, tableName, columnName) {
  const { rows } = await client.query(
    `SELECT MAX(${client.escapeIdentifier(columnName)}) AS max_id FROM ${client.escapeIdentifier(tableName)}`,
  );
  return rows[0].max_id === null ? null : Number(rows[0].max_id);
}

const sourceClient = new pg.Client({ connectionString: args.source });
const targetClient = new pg.Client({ connectionString: args.target });
await Promise.all([sourceClient.connect(), targetClient.connect()]);

try {
  const [sourceSequences, targetSequences] = await Promise.all([
    getOwnedSequences(sourceClient),
    getOwnedSequences(targetClient),
  ]);

  const targetByName = new Map(targetSequences.map((s) => [s.sequence_name, s]));
  const missingOnTarget = sourceSequences.filter((s) => !targetByName.has(s.sequence_name));
  if (missingOnTarget.length > 0) {
    console.error(JSON.stringify({
      status: "schema-mismatch",
      reason: "sequence exists on source but not target",
      sequences: missingOnTarget.map((s) => s.sequence_name),
    }, null, 2));
    process.exit(1);
  }

  const results = [];
  let hadFailure = false;

  for (const seq of sourceSequences) {
    const sourceState = await getSequenceState(sourceClient, seq.sequence_name);
    const sourceMaxId = await getMaxId(sourceClient, seq.table_name, seq.column_name);

    // Sanity check 1: source sequence must not already be behind its own table's data.
    if (sourceMaxId !== null && sourceState.is_called && Number(sourceState.last_value) < sourceMaxId) {
      results.push({ sequence: seq.sequence_name, status: "FAIL", reason: `source sequence last_value (${sourceState.last_value}) is below source table MAX(${seq.column_name}) (${sourceMaxId})` });
      hadFailure = true;
      continue;
    }

    const targetMaxId = await getMaxId(targetClient, seq.table_name, seq.column_name);
    // Sanity check 2: applying the source's sequence state to the target must not
    // land below rows that have already replicated onto the target.
    if (targetMaxId !== null && sourceState.is_called && Number(sourceState.last_value) < targetMaxId) {
      results.push({ sequence: seq.sequence_name, status: "FAIL", reason: `source sequence last_value (${sourceState.last_value}) would be below target table MAX(${seq.column_name}) (${targetMaxId}) — promotion run against stale/incomplete replication` });
      hadFailure = true;
      continue;
    }

    if (args.apply) {
      await targetClient.query(
        `SELECT setval($1, $2, $3)`,
        [seq.sequence_name, sourceState.last_value, sourceState.is_called],
      );
    }
    results.push({
      sequence: seq.sequence_name,
      status: args.apply ? "APPLIED" : "DRY-RUN",
      lastValue: sourceState.last_value,
      isCalled: sourceState.is_called,
    });
  }

  console.log(JSON.stringify({ status: hadFailure ? "failed" : "ok", mode: args.apply ? "apply" : "dry-run", results }, null, 2));
  process.exit(hadFailure ? 1 : 0);
} finally {
  await Promise.all([sourceClient.end(), targetClient.end()]);
}

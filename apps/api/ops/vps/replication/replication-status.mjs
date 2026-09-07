#!/usr/bin/env node
// Reports logical replication status from either the publisher or subscriber side.
// Usage:
//   node replication-status.mjs --role=publisher --url="postgres://..."
//   node replication-status.mjs --role=subscriber --url="postgres://..."
//
// Publisher side reads pg_stat_replication (one row per connected subscriber).
// Subscriber side reads pg_stat_subscription (one row per active subscription worker).
//
// This script only reports state — it never creates, drops, or alters a
// subscription/publication. Real Aiven subscriber status will additionally
// need Aiven's own dashboard/API for anything aiven_extras manages outside
// standard PostgreSQL catalogs; this script only covers what standard
// PostgreSQL system views expose on either side.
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
const role = args.role;
const connectionString = args.url ?? process.env.DATABASE_URL;

if (role !== "publisher" && role !== "subscriber") {
  console.error("Usage: replication-status.mjs --role=publisher|subscriber --url=<connection-string>");
  process.exit(1);
}
if (!connectionString) {
  console.error("Missing connection string: pass --url=... or set DATABASE_URL");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();

try {
  if (role === "publisher") {
    const { rows } = await client.query(`
      SELECT
        application_name,
        state,
        sent_lsn,
        write_lsn,
        flush_lsn,
        replay_lsn,
        pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes,
        write_lag,
        flush_lag,
        replay_lag
      FROM pg_stat_replication
      ORDER BY application_name
    `);
    if (rows.length === 0) {
      console.log(JSON.stringify({ role: "publisher", status: "no connected subscribers", rows: [] }, null, 2));
      process.exit(0);
    }
    console.log(JSON.stringify({ role: "publisher", status: "ok", rows }, null, 2));
  } else {
    const { rows } = await client.query(`
      SELECT
        subname,
        pid,
        received_lsn,
        latest_end_lsn,
        latest_end_time,
        last_msg_send_time,
        last_msg_receipt_time
      FROM pg_stat_subscription
      ORDER BY subname
    `);
    if (rows.length === 0) {
      console.log(JSON.stringify({ role: "subscriber", status: "no active subscriptions", rows: [] }, null, 2));
      process.exit(0);
    }
    console.log(JSON.stringify({ role: "subscriber", status: "ok", rows }, null, 2));
  }
} finally {
  await client.end();
}

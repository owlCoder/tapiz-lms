#!/usr/bin/env node
// Captures a WAL barrier on the publisher and polls the subscriber until it
// proves that barrier has been APPLIED — not merely received/flushed. A
// received-but-not-yet-applied WAL segment is not safe to promote against:
// the subscriber's actual table data may not yet reflect it. This is what
// the seasonal cutover runbooks call before flipping ACTIVE_WRITE_RUNTIME —
// never a fixed `sleep N` as a substitute for this proof.
//
// Usage:
//   node wait-for-barrier.mjs --publisher=<connection-string> --subscriber=<connection-string> \
//     [--timeout-ms=30000] [--poll-interval-ms=500]
//
// Exit code 0 = barrier confirmed applied within the timeout.
// Exit code 1 = timeout — the caller (a runbook step) must ABORT the cutover,
// not proceed on a best-effort basis.
import pg from "pg";

function parseArgs(argv) {
  const args = { timeoutMs: 30_000, pollIntervalMs: 500 };
  for (const arg of argv.slice(2)) {
    const match = /^--([^=]+)=(.*)$/.exec(arg);
    if (!match) continue;
    const [, key, value] = match;
    if (key === "timeout-ms") args.timeoutMs = Number(value);
    else if (key === "poll-interval-ms") args.pollIntervalMs = Number(value);
    else args[key] = value;
  }
  return args;
}

const args = parseArgs(process.argv);

if (!args.publisher || !args.subscriber) {
  console.error("Usage: wait-for-barrier.mjs --publisher=<connection-string> --subscriber=<connection-string> [--timeout-ms=30000] [--poll-interval-ms=500]");
  process.exit(1);
}

const publisherClient = new pg.Client({ connectionString: args.publisher });
const subscriberClient = new pg.Client({ connectionString: args.subscriber });
await Promise.all([publisherClient.connect(), subscriberClient.connect()]);

try {
  // Capture the barrier LSN on the publisher. This should be called immediately
  // after a write-freeze is in effect, so no new writes can land after this point.
  const { rows: [{ barrier }] } = await publisherClient.query(`SELECT pg_current_wal_lsn() AS barrier`);
  console.error(JSON.stringify({ status: "barrier-captured", barrier }));

  const deadline = Date.now() + args.timeoutMs;

  while (Date.now() < deadline) {
    // pg_stat_subscription's latest_end_lsn reflects what the subscriber's apply
    // worker has actually applied, not just what has been received over the wire —
    // this is the field that matters for "safe to promote," unlike received_lsn.
    //
    // This alone is NOT sufficient, though: latest_end_lsn tracks the main apply
    // worker's WAL stream position, which advances independently of each table's
    // initial data copy. A table whose tablesync worker has not yet finished sits in
    // pg_subscription_rel with srsubstate 'i' (init) or 'd' (copying data), and rows
    // already present on the publisher before the subscription existed are NOT
    // applied for that table until it reaches 'r' (ready) or 's' (synchronized) —
    // confirmed by a real run of the local replication toolkit, where latest_end_lsn
    // had already advanced past the barrier while most tables, including one holding
    // a row written before the subscription was created, were still srsubstate 'i'.
    // Both conditions must hold before a promotion is safe.
    // pg_lsn values are hex-segmented text (e.g. "16/B000000") and must never be compared
    // as JavaScript strings — lexicographic string comparison does not match numeric LSN
    // ordering (e.g. "9/A0000000" > "16/B0000000" as strings, despite being numerically
    // smaller). pg_wal_lsn_diff does the comparison in Postgres instead.
    const { rows } = await subscriberClient.query(
      `SELECT subname, latest_end_lsn
       FROM pg_stat_subscription
       WHERE latest_end_lsn IS NOT NULL
         AND pg_wal_lsn_diff(latest_end_lsn, $1::pg_lsn) >= 0`,
      [barrier],
    );
    const { rows: relRows } = await subscriberClient.query(`
      SELECT srsubstate
      FROM pg_subscription_rel
    `);

    const lsnApplied = rows.length > 0;
    const allTablesSynced = relRows.length > 0 && relRows.every((r) => r.srsubstate === "r" || r.srsubstate === "s");
    if (lsnApplied && allTablesSynced) {
      console.log(JSON.stringify({ status: "applied", barrier, confirmedBy: rows[0] }, null, 2));
      process.exit(0);
    }

    await new Promise((resolve) => setTimeout(resolve, args.pollIntervalMs));
  }

  console.error(JSON.stringify({ status: "timeout", barrier, message: "Barrier not confirmed applied within timeout — ABORT the cutover. Do not proceed." }, null, 2));
  process.exit(1);
} finally {
  await Promise.all([publisherClient.end(), subscriberClient.end()]);
}

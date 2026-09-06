#!/usr/bin/env node
// Prints the seeded live session's numeric id for demo subject DEMO-P1 (qrToken "demo-p1-live"),
// so k6-burst.js can be given a real LOADTEST_SESSION_ID without hardcoding an id that shifts
// between seed runs. Connects with plain `pg` directly — no drizzle/schema import needed for one
// SELECT, and this keeps the load-test harness independent of the app's own build output.
import pg from "pg";

const connectionString = process.env.DATABASE_URL
  ?? `postgres://${process.env.POSTGRES_USER}:${process.env.POSTGRES_PASSWORD}@localhost:${process.env.LOADTEST_POSTGRES_PORT ?? "55432"}/${process.env.POSTGRES_DB}`;

const client = new pg.Client({ connectionString });
await client.connect();
const { rows } = await client.query(
  `SELECT id FROM sessions WHERE "qrToken" = $1 LIMIT 1`,
  ["demo-p1-live"],
);
await client.end();

if (rows.length === 0) {
  console.error("No live session found for qrToken 'demo-p1-live' — run seed-demo.ts first.");
  process.exit(1);
}
console.log(rows[0].id);

#!/usr/bin/env node
// Prints the seeded live session's numeric id for demo subject DEMO-P1 (qrToken "demo-p1-live"),
// so k6-burst.js can be given a real LOADTEST_SESSION_ID without hardcoding an id that shifts
// between seed runs. Connects with plain `mysql2/promise` directly — no drizzle/schema import needed
// for one SELECT, and this keeps the load-test harness independent of the app's own build output.
import mysql from "mysql2/promise";

const connection = await mysql.createConnection(
  process.env.DATABASE_URL ?? {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
);
const [rows] = await connection.query(
  "SELECT `id` FROM `sessions` WHERE `qrToken` = ? LIMIT 1",
  ["demo-p1-live"],
);
await connection.end();

if (rows.length === 0) {
  console.error("No live session found for qrToken 'demo-p1-live' — seed local data first: npx tsx apps/api/scripts/modernization/seedLocalApp.ts --reset");
  process.exit(1);
}
console.log(rows[0].id);

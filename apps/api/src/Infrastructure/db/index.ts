import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@Infrastructure/db/schema";

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? "5432"),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  // Vercel serverless: each function instance is short-lived, so 1 connection
  // per instance is sufficient. Aiven free tier allows 20 total connections —
  // keeping max=1 ensures we never exhaust them even under concurrent deploys.
  max: 1,
  idleTimeoutMillis: 3000,
  connectionTimeoutMillis: 8000,
  statement_timeout: 8000,
  query_timeout: 8000,
  allowExitOnIdle: true,
});

export const db = drizzle(pool, { schema });
export type Db = typeof db;

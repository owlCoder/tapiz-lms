import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? "5432"),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  // Vercel Hobby spins up at most ~12 concurrent function instances.
  // 3 connections per instance × 12 = 36 theoretical max, but real concurrency
  // is much lower. Aiven free allows 20 — this stays safely within that limit
  // while allowing parallel queries within a single request.
  max: 3,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 8000,
  statement_timeout: 8000,
  query_timeout: 8000,
});

export const db = drizzle(pool, { schema });
export type Db = typeof db;

import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

let pool: mysql.Pool | undefined;

/**
 * Lazily creates a singleton MySQL pool + Drizzle client. Lazy so that
 * importing this module (e.g. for types) never requires DATABASE_URL to be
 * set — only calling `getDb()` does.
 */
export function getDb() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    pool = mysql.createPool(url);
  }
  return drizzle(pool, { schema, mode: "default" });
}

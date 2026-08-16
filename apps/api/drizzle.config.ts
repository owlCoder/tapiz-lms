import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Hard guard: this repo's schema DDL is applied by hand-run `drizzle-kit push` (no
// migration-state table, no CI gate), so a wrong .env is the only thing standing
// between a laptop and dropping/altering columns on the production database.
// Production host is ***REMOVED*** — push against it only via a
// reviewed, deliberate one-off (temporarily edit this file), never as a default flow.
const PROD_DB_HOST = "***REMOVED***";
if (process.env.DB_HOST === PROD_DB_HOST) {
  throw new Error(
    `Refusing to run drizzle-kit against production (DB_HOST=${PROD_DB_HOST}). ` +
      "Point .env at dev or a local database. See CLAUDE.md 'Migrations / prod schema state'.",
  );
}

export default defineConfig({
  schema: "./src/Infrastructure/db/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    database: process.env.DB_NAME!,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  },
});

import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;
if (databaseUrl && !["mysql:", "mysql2:"].includes(databaseUrl.protocol)) {
  throw new Error("DATABASE_URL must use the mysql:// protocol.");
}
const host = databaseUrl?.hostname ?? process.env.DB_HOST;
const isLocalHost = !!host && (["localhost", "127.0.0.1", "::1"].includes(host)
  || (host === "mysql" && process.env.NODE_ENV !== "production" && process.env.TAPIZ_LOCAL_STACK === "tapiz-mysql-local"));

// Push is an explicit local development workflow only. A remote hostname can
// never be enabled through an environment variable or a production credential.
const isPushCommand = process.argv.some((arg) => arg === "push");
if (isPushCommand && (process.env.DRIZZLE_PUSH !== "true" || !isLocalHost)) {
  throw new Error("Refusing drizzle-kit push: explicitly set DRIZZLE_PUSH=true and target the local MySQL stack.");
}

export default defineConfig({
  schema: "./src/Infrastructure/db/schema/index.ts",
  dialect: "mysql",
  out: "./drizzle",
  dbCredentials: {
    host: host ?? "127.0.0.1",
    port: Number(databaseUrl?.port || process.env.DB_PORT || 3306),
    user: databaseUrl ? decodeURIComponent(databaseUrl.username) : process.env.DB_USER ?? "",
    password: databaseUrl ? decodeURIComponent(databaseUrl.password) : process.env.DB_PASSWORD ?? "",
    database: databaseUrl ? decodeURIComponent(databaseUrl.pathname.slice(1)) : process.env.DB_NAME ?? "",
    ssl: process.env.DB_SSL === "true"
      ? { ca: process.env.DB_SSL_CA?.replace(/\\n/g, "\n"), rejectUnauthorized: true, verifyIdentity: true }
      : undefined,
  },
});

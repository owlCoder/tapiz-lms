import assert from "node:assert/strict";

/** Explicit opt-in, synthetic-only database. Never accept a URL or production hostname. */
export const mysqlIntegrationEnabled = process.env.TAPIZ_MYSQL_TEST === "1";
export async function mysqlTestContext() {
  assert.equal(mysqlIntegrationEnabled, true);
  assert.equal(process.env.NODE_ENV, "test");
  assert.equal(process.env.DATABASE_URL, undefined);
  assert.equal(process.env.DB_HOST, "127.0.0.1");
  // 13306 is the local MySQL stack, 34000 the throwaway TiDB from scripts/local/tidbCheck.sh.
  assert.ok(["13306", "34000"].includes(process.env.DB_PORT ?? ""));
  assert.equal(process.env.DB_USER, "tapiz_runtime_test");
  assert.equal(process.env.DB_NAME, "tapiz_runtime_test");
  // Repositories pull in shared/config, which requires a JWT secret even where no token is issued.
  process.env.JWT_SECRET ??= "mysql-integration-test-secret";
  const context = await import("../../src/Infrastructure/db/index");
  const [[identity]] = await context.pool.query<any[]>("SELECT DATABASE() db, CURRENT_USER() user, VERSION() version");
  assert.equal(identity.db, "tapiz_runtime_test");
  assert.match(identity.user, /^tapiz_runtime_test@/);
  assert.match(identity.version, /^8\.4\.|-TiDB-/);
  return context;
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSeedTarget, redact } from "../src/shared/seedTarget";

/**
 * The seed script deletes rows on `--reset`, so these tests are about one question: can this
 * guard ever be talked into returning `allowed: true` for a production database?
 */

test("checkSeedTarget: allows an explicit localhost host", () => {
  const v = checkSeedTarget({ dbHost: "localhost" });
  assert.equal(v.allowed, true);
});

test("checkSeedTarget: allows loopback and docker host forms", () => {
  for (const host of ["127.0.0.1", "[::1]", "host.docker.internal"]) {
    assert.equal(checkSeedTarget({ dbHost: host }).allowed, true, host);
  }
});

test("checkSeedTarget: allows the named dev Aiven instance", () => {
  const v = checkSeedTarget({ dbHost: "***REMOVED***" });
  assert.equal(v.allowed, true);
});

test("checkSeedTarget: refuses the production Aiven instance", () => {
  const v = checkSeedTarget({ dbHost: "pg-odp-ad-sistem.e.aivencloud.com" });
  assert.equal(v.allowed, false);
  assert.match(v.allowed === false ? v.reason : "", /not recognized as a local or dev database/);
});

test("checkSeedTarget: NODE_ENV=production overrides an otherwise-allowed host", () => {
  const v = checkSeedTarget({ dbHost: "localhost", nodeEnv: "production" });
  assert.equal(v.allowed, false);
  assert.match(v.allowed === false ? v.reason : "", /NODE_ENV=production/);
});

test("checkSeedTarget: refuses when no database is configured", () => {
  assert.equal(checkSeedTarget({}).allowed, false);
  assert.equal(checkSeedTarget({ dbHost: "   " }).allowed, false);
});

/**
 * The near-miss case the word boundaries exist for. A substring match on "dev" would accept
 * every one of these.
 */
test("checkSeedTarget: 'dev' inside a longer word does not make a host a dev host", () => {
  for (const host of [
    "production-device-db.example.com",
    "devops-managed-prod.example.com",
    "pg-developer-relations-prod.example.com",
  ]) {
    assert.equal(checkSeedTarget({ dbHost: host }).allowed, false, host);
  }
});

/**
 * DATABASE_URL wins over DB_HOST in Infrastructure/db/index.ts, so the guard must check the
 * same one the pool will actually connect to. Checking DB_HOST here would approve a dev host
 * while the script wrote to prod.
 */
test("checkSeedTarget: a production DATABASE_URL is refused even when DB_HOST looks like dev", () => {
  const v = checkSeedTarget({
    databaseUrl: "postgres://user:pw@pg-odp-ad-sistem.e.aivencloud.com:5432/defaultdb",
    dbHost: "localhost",
  });
  assert.equal(v.allowed, false);
});

test("checkSeedTarget: a dev DATABASE_URL is allowed", () => {
  const v = checkSeedTarget({
    databaseUrl: "postgres://user:pw@***REMOVED***:5432/defaultdb",
  });
  assert.equal(v.allowed, true);
});

test("checkSeedTarget: host matching is case-insensitive", () => {
  assert.equal(checkSeedTarget({ dbHost: "PG-TAPIZ-DEV.example.com" }).allowed, true);
  assert.equal(checkSeedTarget({ dbHost: "PG-ODP-AD-SISTEM.example.com" }).allowed, false);
});

/** The rejection message quotes the target back, and a URL carries a password. */
test("redact: strips credentials from a connection string", () => {
  assert.equal(
    redact("postgres://admin:s3cret@db.example.com:5432/app"),
    "postgres://***@db.example.com:5432/app",
  );
});

test("redact: leaves a bare host untouched", () => {
  assert.equal(redact("localhost"), "localhost");
});

test("checkSeedTarget: the refusal message never leaks a password", () => {
  const v = checkSeedTarget({
    databaseUrl: "postgres://admin:hunter2@pg-odp-ad-sistem.e.aivencloud.com:5432/defaultdb",
  });
  assert.equal(v.allowed, false);
  assert.ok(!(v.allowed === false ? v.reason : "").includes("hunter2"));
});

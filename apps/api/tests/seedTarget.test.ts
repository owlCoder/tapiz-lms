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

/**
 * Only the hostname may vouch for the target.
 *
 * Every other field of a connection string can carry the word "dev" without the server being a
 * dev server. Matching the whole string let `dev` in the username qualify a production host,
 * which is exactly the bypass this guard exists to prevent.
 */
test("checkSeedTarget: 'dev' outside the hostname does not qualify a production host", () => {
  const prodHost = "pg-odp-ad-sistem.e.aivencloud.com";
  const cases = [
    `postgres://dev:pw@${prodHost}:5432/defaultdb`,
    `postgres://user:dev@${prodHost}:5432/defaultdb`,
    `postgres://user:pw@${prodHost}:5432/dev`,
    `postgres://user:pw@${prodHost}:5432/defaultdb?application_name=dev`,
    `postgres://user:pw@${prodHost}:5432/defaultdb#staging`,
  ];

  for (const databaseUrl of cases) {
    assert.equal(
      checkSeedTarget({ databaseUrl }).allowed,
      false,
      `"dev" outside the host must not qualify ${databaseUrl}`,
    );
  }
});

/** The host still decides in the other direction: a dev host stays allowed whatever surrounds it. */
test("checkSeedTarget: a dev hostname is allowed regardless of the rest of the URL", () => {
  const v = checkSeedTarget({
    databaseUrl: "postgres://prod:prod@***REMOVED***:5432/production",
  });
  assert.equal(v.allowed, true);
});

/** A value that is not a parseable URL must not fail open. */
test("checkSeedTarget: an unparseable connection string is refused", () => {
  assert.equal(checkSeedTarget({ databaseUrl: "postgres://" }).allowed, false);
  assert.equal(checkSeedTarget({ databaseUrl: "not a url at all" }).allowed, false);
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

/**
 * A password containing `@` must not survive redaction.
 *
 * Stopping at the first `@` left the rest of the password in the message the guard prints.
 */
test("redact: strips a password that itself contains an @", () => {
  assert.equal(
    redact("postgres://u:top@secret@prod-host:5432/db"),
    "postgres://***@prod-host:5432/db",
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

import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, writeFileSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectSource, readSourceConfig, type MetadataClient } from "../scripts/modernization/sourcePreflight";

function fakeSource(overrides: { wrongIdentity?: boolean; writable?: number; ddl?: boolean; unreadable?: boolean } = {}) {
  const statements: string[] = [];
  const client: MetadataClient = {
    query: async text => {
      statements.push(text);
      if (text.includes("current_database() AS database")) return { rows: [{ database: overrides.wrongIdentity ? "other" : "source", username: "reader", readonly: "on", default_readonly: "on" }] };
      if (text.includes("WITH RECURSIVE")) return { rows: [{ privileged: false }] };
      if (text.includes("AS writable")) return { rows: [{ writable: overrides.writable ?? 0 }] };
      if (text.includes("AS ddl_capable")) return { rows: [{ ddl_capable: overrides.ddl ?? false }] };
      if (text.includes("AS readable")) return { rows: [{ readable: !overrides.unreadable }] };
      return { rows: [] };
    },
  };
  return { client, statements };
}

test("source preflight verifies identity before reading catalog and always rolls back", async () => {
  const { client, statements } = fakeSource({ wrongIdentity: true });
  await assert.rejects(inspectSource(client, { database: "source", user: "reader" }, false), /identity/);
  assert.equal(statements[0], "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  assert.equal(statements.at(-1), "ROLLBACK");
  assert.equal(statements.length, 3);
});

test("source write privileges or DDL permissions fail closed by default", async () => {
  for (const override of [{ writable: 1 }, { ddl: true }]) {
    const { client, statements } = fakeSource(override);
    await assert.rejects(inspectSource(client, { database: "source", user: "reader" }, false), /write\/DDL/);
    assert.equal(statements.at(-1), "ROLLBACK");
    assert.ok(!statements.some(text => text.includes("AS readable")));
  }
});

test("authorized privileged mode stays read-only and never claims copy readiness", async () => {
  const { client, statements } = fakeSource({ writable: 9 });
  const report = await inspectSource(client, { database: "source", user: "reader" }, true);
  assert.equal(report.privilegeMode, "privileged-role-readonly-override");
  assert.equal(report.copyReady, false);
  assert.ok(report.missingTables.includes("score_rows"));
  assert.ok(statements.every(text => /^(BEGIN .*READ ONLY|SELECT|WITH RECURSIVE|ROLLBACK)/.test(text)));
  assert.equal(statements.at(-1), "ROLLBACK");
});

test("source SELECT permission is required for all in-scope tables even in override mode", async () => {
  const { client, statements } = fakeSource({ writable: 1, unreadable: true });
  await assert.rejects(inspectSource(client, { database: "source", user: "reader" }, true), /missing SELECT/);
  assert.equal(statements.at(-1), "ROLLBACK");
});

test("source config requires private file and always enables verified TLS and readonly startup", () => {
  const dir = mkdtempSync(join(tmpdir(), "tapiz-source-config-"));
  const file = join(dir, ".env");
  try {
    writeFileSync(file, "SOURCE_PG_HOST=example.invalid\nSOURCE_PG_PORT=5432\nSOURCE_PG_USER=reader\nSOURCE_PG_PASSWORD=synthetic\nSOURCE_PG_DATABASE=source\nSOURCE_PG_EXPECTED_DATABASE=source\nSOURCE_PG_EXPECTED_USER=reader\n", { mode: 0o600 });
    const config = readSourceConfig(file);
    assert.deepEqual(config.ssl, { rejectUnauthorized: true });
    assert.match(config.options ?? "", /default_transaction_read_only=on/);
    chmodSync(file, 0o644);
    assert.throws(() => readSourceConfig(file), /private file/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

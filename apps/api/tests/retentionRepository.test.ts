import { test } from "node:test";
import assert from "node:assert/strict";
import type { SQL } from "drizzle-orm";

function fakeDb() {
  let capturedSql = "";
  const db = {
    execute: async (query: SQL) => {
      const { PgDialect } = await import("drizzle-orm/pg-core");
      capturedSql = new PgDialect().sqlToQuery(query).sql;
      return { rowCount: 0, rows: [] };
    },
  };
  return { db, getSql: () => capturedSql };
}

test("practice retention SQL ranks only completed practice attempts per student and quiz", async () => {
  const { RetentionRepository } = await import(
    "../src/Infrastructure/repositories/maintenance/RetentionRepository"
  );
  const { db, getSql } = fakeDb();
  const repo = new RetentionRepository(db as never);

  await repo.deletePracticeQuizAttemptsBatch(10, 5000);

  const sql = getSql();
  assert.match(sql, /ROW_NUMBER\(\) OVER/i);
  assert.match(sql, /PARTITION BY qa\.student_id, qa\.quiz_id/i);
  assert.match(sql, /ORDER BY qa\."submittedAt" DESC, qa\.id DESC/i);
  assert.match(sql, /qz\."isPractice" IS TRUE/i);
  assert.match(sql, /qa\."submittedAt" IS NOT NULL/i);
  assert.match(sql, /attempt_rank > \$1/i);
  assert.match(sql, /LIMIT \$2/i);
  assert.doesNotMatch(sql, /INTERVAL/i);
});

import test from "node:test";
import assert from "node:assert/strict";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";

// Hand-written SQL: a wrong column name only shows up when the statement runs.
test("hand-written retention and API usage queries run on MySQL", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { RetentionRepository } = await import("../src/Infrastructure/repositories/maintenance/RetentionRepository");
  const { RetentionService } = await import("../src/Application/services/maintenance/RetentionService");
  const { ApiUsageRepository } = await import("../src/Infrastructure/repositories/apiUsage/ApiUsageRepository");
  try {
    const retention = new RetentionService(new RetentionRepository(db), { info() {}, warn() {}, error() {} });
    assert.equal((await retention.run({ dryRun: true })).dryRun, true);
    assert.equal((await retention.run({ dryRun: false })).done, true);

    const usage = new ApiUsageRepository(db);
    const to = new Date();
    const from = new Date(to.getTime() - 30 * 24 * 3600 * 1000);
    for (const scope of [{ facultyId: 1 }, { universityId: 1 }]) {
      assert.ok((await usage.getSummary({ ...scope, from, to })).ok, `summary ${JSON.stringify(scope)}`);
      assert.ok((await usage.getSeries({ ...scope, from, to })).ok, `series ${JSON.stringify(scope)}`);
    }
  } finally {
    await closeDb();
  }
});

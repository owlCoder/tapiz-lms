import test from "node:test";
import assert from "node:assert/strict";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";

// Every retention statement is hand-written SQL; a wrong column name only shows up when it runs.
test("retention dry run and run execute every statement on MySQL", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { RetentionRepository } = await import("../src/Infrastructure/repositories/maintenance/RetentionRepository");
  const { RetentionService } = await import("../src/Application/services/maintenance/RetentionService");
  const service = new RetentionService(new RetentionRepository(db), { info() {}, warn() {}, error() {} });
  try {
    const dry = await service.run({ dryRun: true });
    assert.equal(dry.dryRun, true);
    const real = await service.run({ dryRun: false });
    assert.equal(real.done, true);
  } finally {
    await closeDb();
  }
});

import test from "node:test";
import assert from "node:assert/strict";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";

// Hand-written SQL: a wrong column name only shows up when the statement runs.
test("hand-written retention and API usage queries run on MySQL without deleting shared fixtures", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { RetentionRepository } = await import("../src/Infrastructure/repositories/maintenance/RetentionRepository");
  const { ApiUsageRepository } = await import("../src/Infrastructure/repositories/apiUsage/ApiUsageRepository");
  try {
    // The per-university joins (activity/audit logs -> faculties -> universities) in both the
    // counts and the deletes. A 100-year cutoff runs every statement without deleting anything,
    // because other integration tests share this database concurrently (attendanceRetention seeds
    // old attendance on purpose), so the full purge must not run here.
    const retention = new RetentionRepository(db);
    const months = 1200;
    await retention.countPurgeCandidates([], {
      notifications: months, activityLogs: months, auditLogs: months, officeHours: months,
      practiceQuizAttemptsKeepCount: 1000, quizAttemptPayloads: months, loginEvents: months,
    });
    assert.equal(await retention.deleteActivityLogsBatch(months, 10), 0);
    assert.equal(await retention.deleteAuditLogsBatch(months, 10), 0);
    assert.equal(await retention.deleteNotificationsBatch(months, 10), 0);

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

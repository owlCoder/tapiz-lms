import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { apiKeys, dataQualityRemediationRuns } from "../src/Infrastructure/db/schema";
import { DATA_QUALITY_REMEDIATION_ACTIONS } from "../src/Domain/models/DataQualityRemediation";

// Hand-written SQL: a wrong column name only shows up when the statement runs.
test("hand-written retention and API usage queries run on MySQL without deleting shared fixtures", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { RetentionRepository } = await import("../src/Infrastructure/repositories/maintenance/RetentionRepository");
  const { ApiUsageRepository } = await import("../src/Infrastructure/repositories/apiUsage/ApiUsageRepository");
  const { DataQualityRemediationRepository } = await import("../src/Infrastructure/repositories/dataQuality/DataQualityRemediationRepository");
  const { NotificationBaseRepository } = await import("../src/Infrastructure/repositories/notification/NotificationBaseRepository");
  const { writeScoreCellsForColumn } = await import("../src/Infrastructure/cache/quizSubmitScoreSync");
  const { loadDeleteSummary } = await import("../src/Infrastructure/repositories/knowledge/questionBankMutationHelpers");
  let keyId: number | undefined;
  let runId: number | undefined;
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

    // INSERT ... SELECT upserts: ids that match nothing still make the server resolve every column.
    const notifications = new NotificationBaseRepository(db);
    for (const result of [await notifications.markAllRead(-1), await notifications.markOneRead(-1, -1)]) {
      if (!result.ok) throw result.error.cause;
    }

    // A student who does not exist: the quiz score flush runs its INSERT ... SELECT and stops there.
    const flushed = await writeScoreCellsForColumn(-1, -1, [{ studentId: -1, score: 1 }], {
      db, scoreCellRepo: {} as never, logger: { warn: () => {}, error: () => {} } as never,
    });
    assert.equal(flushed.rowsResolved, 0);

    assert.equal((await loadDeleteSummary(db, -1)).totalAttempts, 0);

    const usage = new ApiUsageRepository(db);
    const to = new Date();
    const from = new Date(to.getTime() - 30 * 24 * 3600 * 1000);
    for (const scope of [{ facultyId: 1 }, { universityId: 1 }]) {
      assert.ok((await usage.getSummary({ ...scope, from, to })).ok, `summary ${JSON.stringify(scope)}`);
      assert.ok((await usage.getSeries({ ...scope, from, to })).ok, `series ${JSON.stringify(scope)}`);
    }
    const marker = randomUUID();
    const [key] = await db.insert(apiKeys).values({
      name: marker, keyHash: marker, keyPrefix: marker.slice(0, 16), scopes: [], createdBy: 1,
    }).$returningId();
    keyId = key.id;
    assert.equal((await usage.upsertQuota(keyId, 101, [50, 75, 90], true, 1)).ok, true);
    assert.equal((await usage.upsertHourly([{
      apiKeyId: keyId, universityId: null, facultyId: null, bucketStart: new Date("2098-01-02T00:00:00Z"),
      operationId: "test", statusClass: "2xx", requestCount: 76, latencySumMs: 0, latencyMaxMs: 0,
    }])).ok, true);
    const alerts = await usage.createCrossedThresholdAlerts([keyId], "2098-01-01");
    if (!alerts.ok) throw alerts.error.cause;
    assert.equal(alerts.value, 2);
    assert.equal((await usage.createCrossedThresholdAlerts([keyId], "2098-01-01")).ok, true);
    const stored = await usage.listAlerts({}, keyId);
    assert.ok(stored.ok);
    assert.deepEqual(stored.value.map((alert) => alert.threshold).sort((a, b) => a - b), [50, 75]);

    const [run] = await db.insert(dataQualityRemediationRuns).values({
      createdBy: 1, actionCode: DATA_QUALITY_REMEDIATION_ACTIONS[0], ruleVersion: "test", status: "approved",
      idempotencyKey: marker, requestHash: marker,
    }).$returningId();
    runId = run.id;
    const remediation = new DataQualityRemediationRepository(db);
    const results = await Promise.all([remediation.process(1), remediation.process(1)]);
    for (const result of results) assert.ok(result.ok);
    assert.deepEqual(results.map((result) => result.ok ? result.value.runs : -1).sort(), [0, 1]);
  } finally {
    if (runId !== undefined) await db.delete(dataQualityRemediationRuns).where(eq(dataQualityRemediationRuns.id, runId));
    if (keyId !== undefined) await db.delete(apiKeys).where(eq(apiKeys.id, keyId));
    await closeDb();
  }
});

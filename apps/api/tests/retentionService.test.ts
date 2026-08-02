import { test } from "node:test";
import assert from "node:assert/strict";
import type { ILogger } from "../src/Domain/ports/ILogger";
import type { IRetentionRepository, RetentionCandidateCounts } from "../src/Domain/repositories/maintenance/IRetentionRepository";

const silentLogger: ILogger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

function candidateCounts(overrides: Partial<RetentionCandidateCounts> = {}): RetentionCandidateCounts {
  return {
    attendances: 0,
    notifications: 0,
    activityLogs: 0,
    auditLogs: 0,
    expiredDrafts: 0,
    expiredOfficeHoursSlots: 0,
    practiceQuizAttemptsToDelete: 0,
    quizAttemptPayloadsToStrip: 0,
    loginEvents: 0,
    refreshTokens: 0,
    ...overrides,
  };
}

function buildRepo(overrides: Partial<IRetentionRepository> = {}): IRetentionRepository {
  return {
    listPurgeableAcademicYears: async () => [],
    countPurgeCandidates: async () => candidateCounts(),
    upsertAttendanceSummaries: async () => 0,
    deleteAttendancesBatch: async () => 0,
    deleteNotificationsBatch: async () => 0,
    deleteActivityLogsBatch: async () => 0,
    deleteAuditLogsBatch: async () => 0,
    deleteExpiredDraftsBatch: async () => 0,
    deleteExpiredOfficeHoursSlotsBatch: async () => 0,
    deletePracticeQuizAttemptsBatch: async () => 0,
    stripQuizAttemptPayloadsBatch: async () => 0,
    deleteLoginEventsBatch: async () => 0,
    deleteExpiredRefreshTokensBatch: async () => 0,
    ...overrides,
  };
}

test("retention dry-run reports practice attempt deletion separately from academic payload stripping", async () => {
  const { RetentionService } = await import("../src/Application/services/maintenance/RetentionService");
  const repo = buildRepo({
    countPurgeCandidates: async () => candidateCounts({
      practiceQuizAttemptsToDelete: 17,
      quizAttemptPayloadsToStrip: 23,
    }),
  });

  const report = await new RetentionService(repo, silentLogger).run({ dryRun: true });

  assert.equal(report.dryRun, true);
  assert.equal(report.practiceQuizAttemptsDeleted, 17);
  assert.equal(report.quizAttemptPayloadsStripped, 23);
  assert.equal(report.done, true);
});

test("retention drains completed practice attempts before stripping academic payloads", async () => {
  const { RetentionService } = await import("../src/Application/services/maintenance/RetentionService");
  const calls: string[] = [];
  let practiceBatch = 0;
  let academicPayloadBatch = 0;
  const repo = buildRepo({
    deletePracticeQuizAttemptsBatch: async () => {
      calls.push("practice");
      practiceBatch += 1;
      return practiceBatch === 1 ? 5000 : 2;
    },
    stripQuizAttemptPayloadsBatch: async () => {
      calls.push("payload");
      academicPayloadBatch += 1;
      return academicPayloadBatch === 1 ? 5000 : 1;
    },
  });

  const report = await new RetentionService(repo, silentLogger).run();

  assert.equal(report.practiceQuizAttemptsDeleted, 5002);
  assert.equal(report.quizAttemptPayloadsStripped, 5001);
  assert.deepEqual(calls.slice(0, 3), ["practice", "practice", "payload"]);
  assert.equal(report.done, true);
});

test("retention keeps the latest ten practice attempts per student and quiz", async () => {
  const { RetentionService } = await import("../src/Application/services/maintenance/RetentionService");
  const keepCounts: number[] = [];
  const repo = buildRepo({
    deletePracticeQuizAttemptsBatch: async (keepCount) => {
      keepCounts.push(keepCount);
      return 0;
    },
  });

  const report = await new RetentionService(repo, silentLogger).run();

  assert.deepEqual(keepCounts, [10]);
  assert.equal(report.practiceQuizAttemptsDeleted, 0);
});

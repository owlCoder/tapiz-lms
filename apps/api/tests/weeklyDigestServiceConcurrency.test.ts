import { test } from "node:test";
import assert from "node:assert/strict";
import { Ok, Err } from "../src/shared/result";

process.env.JWT_SECRET = "test-secret";

/**
 * `WeeklyDigestService` is the deprecated predecessor of `DigestService`, still mounted behind
 * `/reports/weekly-digest/run` as a manual fallback until `digest-weekly.yml` has proven itself in
 * production. It carried the same unbounded `Promise.allSettled` fan-out that was fixed there, and
 * in one respect it was worse: it has NO paging, so the fan-out covered every recipient at once
 * rather than a 500-row page, and each slot also held an SMTP send.
 *
 * It had no test of its own, which is how it kept the pattern after the successor lost it. These
 * pin the two properties that matter: the fan-out is bounded, and one assistant's failure still
 * costs only that assistant their digest.
 */

const reportRow = () => ({
  subjectName: "Analiza 1",
  totalSessions: 4,
  avgAttendancePct: 88,
  studentsAtRisk: [],
});

const silentLogger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

test("weekly digest: report builds are bounded, not one in flight per assistant", async () => {
  const recipientCount = 200;
  const assistants = Array.from({ length: recipientCount }, (_, i) => ({
    id: i + 1,
    email: `a${i + 1}@example.test`,
  }));

  let inFlight = 0;
  let maxInFlight = 0;

  const assistantRepo = { findWeeklyDigestRecipients: async () => Ok(assistants) };
  const reportService = {
    buildReport: async () => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      // A macrotask, not `Promise.resolve()`: a sequential loop would masquerade as concurrent
      // against a microtask yield, and this test would then pass on the wrong implementation.
      await new Promise((resolve) => setTimeout(resolve, 0));
      inFlight--;
      return Ok([reportRow()]);
    },
  };
  const emailService = { sendWeeklyDigest: async () => undefined };

  const { WeeklyDigestService } = await import("../src/Application/services/report/WeeklyDigestService");
  const service = new WeeklyDigestService(
    assistantRepo as never,
    reportService as never,
    emailService as never,
    silentLogger as never,
  );

  const result = await service.sendDigests();

  assert.equal(result.ok, true);
  assert.equal((result as { ok: true; value: number }).value, recipientCount);
  assert.ok(
    maxInFlight <= 5,
    `report builds must stay within the concurrency limit; observed ${maxInFlight} in flight at once`,
  );
  // Guards the opposite rewrite: fully sequential is connection-safe but would not fit the 60s
  // function budget, and this service holds an SMTP send per slot on top of the queries.
  assert.ok(maxInFlight > 1, `builds must still overlap; observed ${maxInFlight}`);
});

test("weekly digest: one assistant's failure does not cost the others theirs", async () => {
  // The bounded helper has `Promise.all` semantics, so an unwrapped rejection would abort the whole
  // run. Under the previous `allSettled` this was free; keeping it now takes a deliberate wrapper,
  // and losing it would turn one broken report into a silent cron that mails nobody.
  const assistants = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, email: `a${i + 1}@example.test` }));

  const assistantRepo = { findWeeklyDigestRecipients: async () => Ok(assistants) };
  const reportService = {
    buildReport: async (assistantId: number) => {
      if (assistantId % 5 === 0) throw new Error("report build exploded");
      return Ok([reportRow()]);
    },
  };
  const mailed: string[] = [];
  const emailService = {
    sendWeeklyDigest: async (email: string) => {
      mailed.push(email);
    },
  };

  const { WeeklyDigestService } = await import("../src/Application/services/report/WeeklyDigestService");
  const service = new WeeklyDigestService(
    assistantRepo as never,
    reportService as never,
    emailService as never,
    silentLogger as never,
  );

  const result = await service.sendDigests();

  assert.equal(result.ok, true);
  // 4 of the 20 throw (ids 5, 10, 15, 20); the other 16 must still be mailed and counted.
  assert.equal((result as { ok: true; value: number }).value, 16);
  assert.equal(mailed.length, 16);
  assert.ok(!mailed.includes("a5@example.test"), "a failed build must not report as mailed");
  assert.ok(mailed.includes("a4@example.test"), "a healthy recipient must survive a neighbour's failure");
});

test("weekly digest: a repository failure is surfaced rather than reported as zero sent", async () => {
  // "0 assistants mailed" and "the recipient query failed" look identical in a cron log otherwise.
  const assistantRepo = { findWeeklyDigestRecipients: async () => Err("db down", 500) };
  const { WeeklyDigestService } = await import("../src/Application/services/report/WeeklyDigestService");
  const service = new WeeklyDigestService(
    assistantRepo as never,
    { buildReport: async () => Ok([]) } as never,
    { sendWeeklyDigest: async () => undefined } as never,
    silentLogger as never,
  );

  const result = await service.sendDigests();

  assert.equal(result.ok, false);
});

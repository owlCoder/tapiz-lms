import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReportData } from "../src/Domain/dto/reports/ReportDataDto";
import type {
  DigestRecipientRow,
  IDigestRepository,
  StudentDigestDeadlineRow,
  StudentDigestGradeRow,
  StudentDigestRecipientRow,
} from "../src/Domain/repositories/digest/IDigestRepository";
import type { DigestRunCadence } from "../src/Domain/models/DigestCadence";
import type {
  DigestBatchResult,
  StaffDigestRecipient,
  StudentDigestRecipient,
} from "../src/Domain/ports/IEmailService";

/**
 * Digest cron (#71). Covers the three behaviours the feature stands or falls on:
 * cadence selection, empty-digest suppression, and a mail-service failure not aborting the run.
 */

const Ok = <T>(value: T) => ({ ok: true as const, value });

function reportRow(overrides: Partial<ReportData> = {}): ReportData {
  return {
    subjectId: 1,
    subjectName: "Programiranje",
    subjectCode: "PR1",
    academicYear: "2025/2026",
    absenceThreshold: 5,
    totalSessions: 2,
    enrolledCount: 30,
    avgAttendancePct: 82,
    studentsAtRisk: [],
    sessionAttendance: [],
    lowestSessions: [],
    periodStart: "2026-07-22",
    periodEnd: "2026-07-29",
    ...overrides,
  };
}

interface Recorded {
  staffCalls: { cadence: DigestRunCadence; batch: StaffDigestRecipient[] }[];
  studentCalls: { cadence: DigestRunCadence; batch: StudentDigestRecipient[] }[];
  staffRecipientQueries: { cadence: DigestRunCadence; limit: number; afterId?: number }[];
  studentRecipientQueries: { limit: number; afterId?: number }[];
  deadlineQueries: { studentIds: number[]; windowDays: number }[];
  gradeQueries: { studentIds: number[]; windowDays: number }[];
  reportPeriods: number[];
  warnings: string[];
}

interface Fixture {
  staff?: DigestRecipientRow[];
  students?: StudentDigestRecipientRow[];
  deadlines?: StudentDigestDeadlineRow[];
  grades?: StudentDigestGradeRow[];
  emailPreferences?: { recipientId: number; category: "GENERAL" | "GRADES" | "ASSIGNMENTS" | "OFFICE_HOURS" | "EXAMS"; enabled: boolean }[];
  report?: ReportData[];
  /** Throw from the staff mail call, simulating an unreachable mail service. */
  failStaffMail?: boolean;
  failStudentMail?: boolean;
}

async function buildService(fixture: Fixture) {
  const rec: Recorded = {
    staffCalls: [],
    studentCalls: [],
    staffRecipientQueries: [],
    studentRecipientQueries: [],
    deadlineQueries: [],
    gradeQueries: [],
    reportPeriods: [],
    warnings: [],
  };

  // Both recipient mocks honour the keyset cursor, so a paging service walks the fixture to its end
  // instead of being handed the same page forever (which would hang the walk at the page ceiling).
  const page = <T extends { id: number }>(rows: T[], limit: number, afterId?: number): T[] =>
    rows.filter((r) => afterId === undefined || r.id > afterId).slice(0, limit);

  const repo: IDigestRepository = {
    findStaffRecipients: async (cadence, limit, afterId) => {
      rec.staffRecipientQueries.push({ cadence, limit, afterId });
      return Ok(page(fixture.staff ?? [], limit, afterId));
    },
    findStudentRecipients: async (_cadence, limit, afterId) => {
      rec.studentRecipientQueries.push({ limit, afterId });
      return Ok(page(fixture.students ?? [], limit, afterId));
    },
    findUpcomingDeadlines: async (studentIds, windowDays) => {
      rec.deadlineQueries.push({ studentIds, windowDays });
      return Ok(fixture.deadlines ?? []);
    },
    findRecentGrades: async (studentIds, windowDays) => {
      rec.gradeQueries.push({ studentIds, windowDays });
      return Ok(fixture.grades ?? []);
    },
    findEmailPreferences: async () => Ok(fixture.emailPreferences ?? []),
  };

  const reportService = {
    buildReport: async (_id: number, periodDays: number) => {
      rec.reportPeriods.push(periodDays);
      return Ok(fixture.report ?? [reportRow()]);
    },
  };

  const emptyResult: DigestBatchResult = { sent: 0, failed: [] };
  const emailService = {
    sendStaffDigestBatch: async (cadence: DigestRunCadence, batch: StaffDigestRecipient[]) => {
      rec.staffCalls.push({ cadence, batch });
      if (fixture.failStaffMail) throw new Error("mail service unreachable");
      return { sent: batch.length, failed: [] };
    },
    sendStudentDigestBatch: async (cadence: DigestRunCadence, batch: StudentDigestRecipient[]) => {
      rec.studentCalls.push({ cadence, batch });
      if (fixture.failStudentMail) throw new Error("mail service unreachable");
      return { sent: batch.length, failed: [] };
    },
    ...emptyResult,
  };

  const logger = {
    info: () => {},
    warn: (msg: string) => { rec.warnings.push(msg); },
    error: () => {},
    debug: () => {},
  };

  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(
    repo,
    reportService as never,
    emailService as never,
    logger as never,
    "https://app.example.test",
  );
  return { service, rec };
}

// ── Cadence boundary ────────────────────────────────────────────────────────────────────────────

test("sendDigests: a weekly run summarises 7 days and asks the repo for weekly recipients", async () => {
  const { service, rec } = await buildService({ staff: [{ id: 1, email: "a@example.test" }] });

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  assert.deepEqual(rec.reportPeriods, [7]);
  assert.equal(rec.staffRecipientQueries[0].cadence, "weekly");
  assert.equal(rec.staffCalls[0].cadence, "weekly");
});

test("sendDigests: a daily run summarises 1 day, not the same 7-day roll-up resent daily", async () => {
  const { service, rec } = await buildService({ staff: [{ id: 1, email: "a@example.test" }] });

  await service.sendDigests("daily");

  assert.deepEqual(rec.reportPeriods, [1]);
  assert.equal(rec.staffRecipientQueries[0].cadence, "daily");
  assert.equal(rec.staffCalls[0].cadence, "daily");
});

test("sendDigests: cadence selects recipients, so a daily run never mails a weekly subscriber", async () => {
  // The repo is the only thing that knows who subscribed; the service must pass the run's cadence
  // straight through rather than fetching everyone and filtering afterwards.
  const { service, rec } = await buildService({ staff: [] });

  await service.sendDigests("daily");

  assert.equal(rec.staffRecipientQueries.length, 1);
  assert.equal(rec.staffRecipientQueries[0].cadence, "daily");
  // Nobody opted into daily -> no mail call at all.
  assert.equal(rec.staffCalls.length, 0);
});

test("sendDigests: the student deadline window widens with the cadence", async () => {
  const students = [{ id: 5, email: "s@example.test", firstName: "Ana" }];
  const deadlines = [
    { studentId: 5, subjectName: "PR1", title: "Kviz 1", closesAt: new Date("2026-07-30T10:00:00Z") },
  ];

  const daily = await buildService({ students, deadlines });
  await daily.service.sendDigests("daily");
  assert.equal(daily.rec.deadlineQueries[0].windowDays, 2);
  assert.equal(daily.rec.gradeQueries[0].windowDays, 1);

  const weekly = await buildService({ students, deadlines });
  await weekly.service.sendDigests("weekly");
  assert.equal(weekly.rec.deadlineQueries[0].windowDays, 7);
  assert.equal(weekly.rec.gradeQueries[0].windowDays, 7);
});

// ── Empty-digest suppression ────────────────────────────────────────────────────────────────────

test("sendDigests: an assistant whose subjects held no sessions is dropped, not sent an empty digest", async () => {
  const { service, rec } = await buildService({
    staff: [{ id: 1, email: "a@example.test" }],
    report: [reportRow({ totalSessions: 0 })],
  });

  const result = await service.sendDigests("daily");

  assert.equal(result.ok, true);
  assert.equal(rec.staffCalls.length, 0, "no mail request should be made at all");
  assert.equal((result as { ok: true; value: { staffSent: number } }).value.staffSent, 0);
});

test("sendDigests: only subjects with sessions reach the mail payload", async () => {
  const { service, rec } = await buildService({
    staff: [{ id: 1, email: "a@example.test" }],
    report: [
      reportRow({ subjectName: "Held", totalSessions: 3 }),
      reportRow({ subjectName: "Quiet", totalSessions: 0 }),
    ],
  });

  await service.sendDigests("weekly");

  const names = rec.staffCalls[0].batch[0].subjects.map((s) => s.subjectName);
  assert.deepEqual(names, ["Held"]);
});

test("sendDigests: a student with no deadlines and no grades gets no email", async () => {
  const { service, rec } = await buildService({
    students: [{ id: 5, email: "s@example.test", firstName: "Ana" }],
    deadlines: [],
    grades: [],
  });

  const result = await service.sendDigests("daily");

  assert.equal(result.ok, true);
  assert.equal(rec.studentCalls.length, 0);
  assert.equal((result as { ok: true; value: { studentsSent: number } }).value.studentsSent, 0);
});

test("sendDigests: a student with only a grade (no deadline) still gets their digest", async () => {
  // Suppression must mean "nothing at all to say", not "missing one of the two sections".
  const { service, rec } = await buildService({
    students: [{ id: 5, email: "s@example.test", firstName: "Ana" }],
    grades: [{ studentId: 5, subjectName: "PR1", columnName: "Kolokvijum", points: 18, maxPoints: 20 }],
  });

  await service.sendDigests("weekly");

  assert.equal(rec.studentCalls.length, 1);
  assert.equal(rec.studentCalls[0].batch[0].grades.length, 1);
  assert.equal(rec.studentCalls[0].batch[0].deadlines.length, 0);
});

test("sendDigests: category email opt-outs suppress only their matching digest section", async () => {
  const { service, rec } = await buildService({
    students: [{ id: 5, email: "s@example.test", firstName: "Ana" }],
    deadlines: [{ studentId: 5, subjectName: "PR1", title: "Kviz 1", closesAt: new Date("2026-07-30T10:00:00Z") }],
    grades: [{ studentId: 5, subjectName: "PR1", columnName: "Kolokvijum", points: 18, maxPoints: 20 }],
    emailPreferences: [{ recipientId: 5, category: "GRADES", enabled: false }],
  });

  await service.sendDigests("daily");

  assert.equal(rec.studentCalls.length, 1);
  assert.equal(rec.studentCalls[0].batch[0].grades.length, 0);
  assert.equal(rec.studentCalls[0].batch[0].deadlines.length, 1);
});

test("sendDigests: per-student rows are grouped to their own recipient, never mixed", async () => {
  const { service, rec } = await buildService({
    students: [
      { id: 5, email: "ana@example.test", firstName: "Ana" },
      { id: 6, email: "bob@example.test", firstName: "Bob" },
      { id: 7, email: "quiet@example.test", firstName: "Quiet" },
    ],
    deadlines: [
      { studentId: 5, subjectName: "PR1", title: "Kviz A", closesAt: new Date("2026-07-30T10:00:00Z") },
      { studentId: 6, subjectName: "PR2", title: "Kviz B", closesAt: new Date("2026-07-31T10:00:00Z") },
    ],
    grades: [{ studentId: 5, subjectName: "PR1", columnName: "Vežbe", points: 9, maxPoints: 10 }],
  });

  await service.sendDigests("weekly");

  const batch = rec.studentCalls[0].batch;
  // The student with nothing is suppressed; the other two carry only their own rows.
  assert.equal(batch.length, 2);
  const ana = batch.find((r) => r.to === "ana@example.test");
  const bob = batch.find((r) => r.to === "bob@example.test");
  assert.deepEqual(ana?.deadlines.map((d) => d.title), ["Kviz A"]);
  assert.equal(ana?.grades.length, 1);
  assert.deepEqual(bob?.deadlines.map((d) => d.title), ["Kviz B"]);
  assert.equal(bob?.grades.length, 0);
});

// ── Failure isolation ───────────────────────────────────────────────────────────────────────────

test("sendDigests: a mail-service failure is reported, not thrown, so the run completes", async () => {
  const { service } = await buildService({
    staff: [{ id: 1, email: "a@example.test" }],
    failStaffMail: true,
  });

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true, "an unreachable mail service must not fail the whole run");
  const value = (result as { ok: true; value: { staffSent: number; staffFailed: number } }).value;
  assert.equal(value.staffSent, 0);
  assert.equal(value.staffFailed, 1);
});

test("sendDigests: a staff mail failure does not stop the student digests going out", async () => {
  const { service, rec } = await buildService({
    staff: [{ id: 1, email: "a@example.test" }],
    students: [{ id: 5, email: "s@example.test", firstName: "Ana" }],
    grades: [{ studentId: 5, subjectName: "PR1", columnName: "Kolokvijum", points: 18, maxPoints: 20 }],
    failStaffMail: true,
  });

  const result = await service.sendDigests("weekly");

  const value = (result as { ok: true; value: { staffFailed: number; studentsSent: number } }).value;
  assert.equal(value.staffFailed, 1);
  assert.equal(value.studentsSent, 1, "the other audience must still be served");
  assert.equal(rec.studentCalls.length, 1);
});

test("sendDigests: one assistant's failed report build does not cost the others their digest", async () => {
  const rec: string[] = [];
  const repo: IDigestRepository = {
    findStaffRecipients: async () =>
      Ok([
        { id: 1, email: "boom@example.test" },
        { id: 2, email: "fine@example.test" },
      ]),
    findStudentRecipients: async () => Ok([]),
    findUpcomingDeadlines: async () => Ok([]),
    findRecentGrades: async () => Ok([]),
  };
  const reportService = {
    buildReport: async (id: number) => {
      if (id === 1) throw new Error("report build exploded");
      return Ok([reportRow()]);
    },
  };
  const emailService = {
    sendStaffDigestBatch: async (_c: DigestRunCadence, batch: StaffDigestRecipient[]) => {
      rec.push(...batch.map((b) => b.to));
      return { sent: batch.length, failed: [] };
    },
    sendStudentDigestBatch: async () => ({ sent: 0, failed: [] }),
  };
  const logger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(repo, reportService as never, emailService as never, logger as never, null);

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  assert.deepEqual(rec, ["fine@example.test"]);
});

// ── Report-build fan-out (DB connection pressure) ───────────────────────────────────────────────

test("sendDigests: report builds are bounded, not one in-flight per recipient", async () => {
  /*
   * The regression this guards: the page was fanned out with `Promise.allSettled`, so a full page
   * put 500 report builds in flight at once. Each is a distinct per-assistant cache key, hence a
   * cold miss issuing ~3 queries — ~1500 concurrent queries from one invocation against a `pg` Pool
   * with `max: 1` on a 20-connection tier. This asserts the observed peak, so reverting to the
   * unbounded version fails here rather than only in production.
   */
  const pageSize = 500;
  const staff = Array.from({ length: pageSize }, (_, i) => ({ id: i + 1, email: `a${i + 1}@example.test` }));

  let inFlight = 0;
  let maxInFlight = 0;
  const repo: IDigestRepository = {
    findStaffRecipients: async (_c, limit, afterId) =>
      Ok(staff.filter((r) => afterId === undefined || r.id > afterId).slice(0, limit)),
    findStudentRecipients: async () => Ok([]),
    findUpcomingDeadlines: async () => Ok([]),
    findRecentGrades: async () => Ok([]),
  };
  const reportService = {
    buildReport: async () => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      // Yield across a macrotask so every caller that *could* overlap actually does; a bare
      // `await Promise.resolve()` would let a sequential loop masquerade as concurrent.
      await new Promise((resolve) => setTimeout(resolve, 0));
      inFlight--;
      return Ok([reportRow()]);
    },
  };
  const emailService = {
    sendStaffDigestBatch: async (_c: DigestRunCadence, batch: StaffDigestRecipient[]) => ({ sent: batch.length, failed: [] }),
    sendStudentDigestBatch: async () => ({ sent: 0, failed: [] }),
  };
  const logger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(repo, reportService as never, emailService as never, logger as never, null);

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  assert.equal((result as { ok: true; value: { staffSent: number } }).value.staffSent, pageSize);
  assert.ok(
    maxInFlight <= 5,
    `report builds must stay within the concurrency limit; observed ${maxInFlight} in flight at once`,
  );
  // Guards the opposite mistake: a fully sequential rewrite would leave the 60s `maxDuration`
  // budget unmet at 500 recipients per page.
  assert.ok(maxInFlight > 1, `builds must still overlap; observed ${maxInFlight}`);
});

test("sendDigests: a rejected report build inside the bounded walk does not lose the rest of the page", async () => {
  // `mapWithConcurrency` has `Promise.all` semantics, so an unwrapped rejection would abort the
  // whole page. Failure must stay scoped to the one recipient, as it was under `allSettled`.
  const mailed: string[] = [];
  const staff = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, email: `a${i + 1}@example.test` }));
  const repo: IDigestRepository = {
    findStaffRecipients: async () => Ok(staff),
    findStudentRecipients: async () => Ok([]),
    findUpcomingDeadlines: async () => Ok([]),
    findRecentGrades: async () => Ok([]),
  };
  const reportService = {
    // Several failures spread across the page, so at least one lands mid-flight rather than last.
    buildReport: async (id: number) => {
      if (id % 5 === 0) throw new Error("report build exploded");
      return Ok([reportRow()]);
    },
  };
  const emailService = {
    sendStaffDigestBatch: async (_c: DigestRunCadence, batch: StaffDigestRecipient[]) => {
      mailed.push(...batch.map((b) => b.to));
      return { sent: batch.length, failed: [] };
    },
    sendStudentDigestBatch: async () => ({ sent: 0, failed: [] }),
  };
  const logger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(repo, reportService as never, emailService as never, logger as never, null);

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  // 4 of 20 threw; the other 16 must still have been mailed.
  assert.equal(mailed.length, 16);
  assert.ok(!mailed.includes("a5@example.test"), "the failing recipient is dropped");
  assert.ok(mailed.includes("a6@example.test"), "a recipient after a failure is still served");
  assert.ok(mailed.includes("a19@example.test"), "the tail of the page survives an earlier failure");
});

test("sendDigests: recipients are requested in bounded pages, so one page cannot grow unbounded", async () => {
  const { service, rec } = await buildService({ staff: [{ id: 1, email: "a@example.test" }] });

  await service.sendDigests("weekly");

  assert.ok(rec.staffRecipientQueries[0].limit > 0, "a limit must be passed");
  assert.ok(Number.isFinite(rec.staffRecipientQueries[0].limit));
  // The first page starts at the beginning of the audience, not at some cursor.
  assert.equal(rec.staffRecipientQueries[0].afterId, undefined);
});

// ── Audience paging (no starvation past the first page) ─────────────────────────────────────────

test("sendDigests: an audience larger than one page is walked to the end, not truncated", async () => {
  // The regression this guards: a single capped query served the same first N recipients on every
  // run, so everyone past the cap was deterministically starved and never received a digest.
  const pageSize = 500;
  const staff = Array.from({ length: pageSize + 3 }, (_, i) => ({
    id: i + 1,
    email: `a${i + 1}@example.test`,
  }));
  const { service, rec } = await buildService({ staff });

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  // Page 1 uncursored, page 2 cursored on the last id of page 1.
  assert.equal(rec.staffRecipientQueries.length, 2);
  assert.equal(rec.staffRecipientQueries[0].afterId, undefined);
  assert.equal(rec.staffRecipientQueries[1].afterId, pageSize);

  // Everyone was mailed exactly once, including the recipients past the old cap.
  const mailed = rec.staffCalls.flatMap((c) => c.batch.map((b) => b.to));
  assert.equal(mailed.length, staff.length);
  assert.equal(new Set(mailed).size, staff.length);
  assert.ok(mailed.includes(`a${pageSize + 1}@example.test`), "recipient past the page size must be served");
  assert.ok(mailed.includes(`a${staff.length}@example.test`), "the last recipient must be served");
});

test("sendDigests: students past the first page are served too", async () => {
  const pageSize = 500;
  const students = Array.from({ length: pageSize + 1 }, (_, i) => ({
    id: i + 1,
    email: `s${i + 1}@example.test`,
    firstName: `S${i + 1}`,
  }));
  // Every student has one grade, so nobody is suppressed and the count is exact.
  const grades = students.map((s) => ({
    studentId: s.id,
    subjectName: "PR1",
    columnName: "Kolokvijum",
    points: 10,
    maxPoints: 10,
  }));
  const { service, rec } = await buildService({ students, grades });

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, true);
  assert.equal(rec.studentRecipientQueries.length, 2);
  assert.equal(rec.studentRecipientQueries[1].afterId, pageSize);
  const mailed = rec.studentCalls.flatMap((c) => c.batch.map((b) => b.to));
  assert.ok(mailed.includes(`s${pageSize + 1}@example.test`));
  assert.equal((result as { ok: true; value: { studentsSent: number } }).value.studentsSent, students.length);
});

test("sendDigests: one mail request per <=100 recipients, even across pages", async () => {
  // Batching is a correctness constraint: the mail service rate-limits per IP and all LMS mail
  // shares one egress IP, so a per-recipient send would starve 2FA and password-reset mail.
  const staff = Array.from({ length: 250 }, (_, i) => ({ id: i + 1, email: `a${i + 1}@example.test` }));
  const { service, rec } = await buildService({ staff });

  await service.sendDigests("weekly");

  assert.equal(rec.staffCalls.length, 3, "250 recipients must be 3 requests, not 250");
  for (const call of rec.staffCalls) {
    assert.ok(call.batch.length <= 100, `batch of ${call.batch.length} exceeds the 100 ceiling`);
  }
});

test("sendDigests: a page failure mid-walk keeps the pages already delivered", async () => {
  const pageSize = 500;
  const firstPage = Array.from({ length: pageSize }, (_, i) => ({ id: i + 1, email: `a${i + 1}@example.test` }));
  const sent: string[] = [];
  let call = 0;
  const repo: IDigestRepository = {
    findStaffRecipients: async () => {
      call++;
      // Page 1 succeeds; the cursored page 2 fails.
      return call === 1 ? Ok(firstPage) : { ok: false as const, error: "db down", statusCode: 500 };
    },
    findStudentRecipients: async () => Ok([]),
    findUpcomingDeadlines: async () => Ok([]),
    findRecentGrades: async () => Ok([]),
  };
  const emailService = {
    sendStaffDigestBatch: async (_c: DigestRunCadence, batch: StaffDigestRecipient[]) => {
      sent.push(...batch.map((b) => b.to));
      return { sent: batch.length, failed: [] };
    },
    sendStudentDigestBatch: async () => ({ sent: 0, failed: [] }),
  };
  const logger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };
  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(
    repo,
    { buildReport: async () => Ok([reportRow()]) } as never,
    emailService as never,
    logger as never,
    null,
  );

  const result = await service.sendDigests("weekly");

  // Partial success, not a thrown run and not a discarded first page.
  assert.equal(result.ok, true);
  assert.equal(sent.length, pageSize);
  assert.equal((result as { ok: true; value: { staffSent: number } }).value.staffSent, pageSize);
});

test("sendDigests: a repository failure for both audiences surfaces as an error", async () => {
  const repo: IDigestRepository = {
    findStaffRecipients: async () => ({ ok: false as const, error: "db down", statusCode: 500 }),
    findStudentRecipients: async () => ({ ok: false as const, error: "db down", statusCode: 500 }),
    findUpcomingDeadlines: async () => Ok([]),
    findRecentGrades: async () => Ok([]),
  };
  const logger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };
  const { DigestService } = await import("../src/Application/services/report/DigestService");
  const service = new DigestService(
    repo,
    { buildReport: async () => Ok([]) } as never,
    { sendStaffDigestBatch: async () => ({ sent: 0, failed: [] }), sendStudentDigestBatch: async () => ({ sent: 0, failed: [] }) } as never,
    logger as never,
    null,
  );

  const result = await service.sendDigests("weekly");

  assert.equal(result.ok, false);
});

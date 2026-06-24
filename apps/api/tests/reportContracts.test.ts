import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IReportBaseService } from "../src/Domain/services/report/IReportBaseService";
import type { ReportData } from "../src/Domain/dto/reports/ReportDataDto";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(reportService: Partial<IReportBaseService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createReportRouter } = await import("../src/Presentation/routes/report/reportRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/reports", createReportRouter(reportService as IReportBaseService));
  return app;
}

const assistantToken = (sub = 1) => signToken({ sub, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 5, email: "student@example.com", role: "student" });

const sampleReports: ReportData[] = [
  {
    subjectId: 1,
    subjectName: "Algoritmi",
    subjectCode: "ALG101",
    academicYear: "2025/2026",
    absenceThreshold: 4,
    totalSessions: 10,
    enrolledCount: 30,
    avgAttendancePct: 82,
    studentsAtRisk: [
      {
        studentId: 11,
        firstName: "Petar",
        lastName: "Petrović",
        indexNumber: 123,
        smer: "SI",
        enrollmentYear: 2023,
        attended: 4,
        totalSessions: 10,
        attendancePct: 40,
        remainingAllowed: 0,
      },
    ],
    sessionAttendance: [
      { sessionNumber: 1, sessionType: "predavanje", count: 28, pct: 93, createdAt: new Date("2026-01-10T10:00:00Z") },
    ],
    lowestSessions: [{ sessionNumber: 1, count: 28, pct: 93 }],
    periodStart: "2026-06-01T00:00:00.000Z",
    periodEnd: "2026-06-08T00:00:00.000Z",
  },
];

test("reportWeekly: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ buildReport: async () => ({ ok: true, value: sampleReports }) });

  const res = await app.request("/reports/weekly");

  assert.equal(res.status, 401);
});

test("reportWeekly: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ buildReport: async () => ({ ok: true, value: sampleReports }) });

  const res = await app.request("/reports/weekly", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("reportWeekly: an assistant gets a schema-valid weekly report as 200", async () => {
  let received: { assistantId: number; periodDays: number } | undefined;
  const app = await buildApp({
    buildReport: async (assistantId, periodDays) => {
      received = { assistantId, periodDays };
      return { ok: true, value: sampleReports };
    },
  });

  const res = await app.request("/reports/weekly", {
    headers: { authorization: `Bearer ${assistantToken(9)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { period: string; reports: ReportData[] };
  assert.equal(body.period, "weekly");
  assert.equal(body.reports.length, 1);
  assert.equal(body.reports[0]?.subjectCode, "ALG101");
  assert.deepEqual(received, { assistantId: 9, periodDays: 7 });
});

test("reportMonthly: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ buildReport: async () => ({ ok: true, value: sampleReports }) });

  const res = await app.request("/reports/monthly");

  assert.equal(res.status, 401);
});

test("reportMonthly: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ buildReport: async () => ({ ok: true, value: sampleReports }) });

  const res = await app.request("/reports/monthly", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("reportMonthly: an assistant gets a schema-valid monthly report as 200", async () => {
  let received: { assistantId: number; periodDays: number } | undefined;
  const app = await buildApp({
    buildReport: async (assistantId, periodDays) => {
      received = { assistantId, periodDays };
      return { ok: true, value: sampleReports };
    },
  });

  const res = await app.request("/reports/monthly", {
    headers: { authorization: `Bearer ${assistantToken(3)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { period: string; reports: ReportData[] };
  assert.equal(body.period, "monthly");
  assert.deepEqual(received, { assistantId: 3, periodDays: 30 });
});

test("reportWeekly: an invalid response shape (non-numeric subjectId) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    buildReport: async () => ({
      ok: true,
      value: [{ ...sampleReports[0], subjectId: "x" as never }],
    }),
  });

  const res = await app.request("/reports/weekly", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("reportMonthly: an invalid response shape (missing reports field) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    buildReport: async () => ({ ok: true, value: undefined as unknown as ReportData[] }),
  });

  const res = await app.request("/reports/monthly", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("reportWeekly: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ buildReport: async () => Err("Greška pri generisanju izveštaja", 500) });

  const res = await app.request("/reports/weekly", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("reportMonthly: a structured service error (ErrCode) surfaces with its mapped status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ buildReport: async () => ErrCode(MessageCode.ACCESS_DENIED) });

  const res = await app.request("/reports/monthly", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  // ACCESS_DENIED maps to 403 (StatusByMessageCode) — distinct from the role-based 403 above,
  // this is the service layer's own structured-error status passthrough.
  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "ACCESS_DENIED");
});

test("reportContractManifest: both routes are typescript-only (no android target)", async () => {
  const { reportContractManifest } = await import("../src/Presentation/contracts/report/reportContracts");

  assert.equal(reportContractManifest.routes.length, 2);
  for (const route of reportContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
  }
});

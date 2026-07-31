import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ITimetableService, RoomOccupancyReport } from "../src/Domain/services/timetable/ITimetableService";
import type { TimetablePdfClient } from "../src/Application/services/timetable/TimetablePdfClient";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

const facultyManagerToken = (facultyId: number | null = 2) =>
  signToken({ sub: 9, email: "fm@example.com", role: "faculty_manager", facultyId });
const studentToken = () => signToken({ sub: 5, email: "student@example.com", role: "student" });

const sampleReport: RoomOccupancyReport = {
  version: {
    id: 11,
    facultyId: 2,
    studyProgramId: 3,
    semester: 3,
    academicYear: "2025/26",
    status: "draft",
    label: "ПР 3",
    generatedAt: "2026-01-01T00:00:00.000Z",
    publishedAt: null,
    createdByUserId: 9,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  studyProgramLabel: "Примењено софтверско инжењерство",
  weeklyCapacityHours: 40,
  rooms: [{
    roomId: 1,
    name: "НТП-316",
    roomType: "lab",
    capacity: 16,
    sessions: [{
      dayOfWeek: 1,
      startTime: "11:15",
      endTime: "14:00",
      groupLabel: "3,4",
      sessionType: "exercise_auditory",
      subjectName: "Основи електроенергетике",
      schoolHours: 3,
    }],
  }],
};

async function buildApp(
  service: Partial<ITimetableService>,
  pdfClient: Partial<TimetablePdfClient> = {},
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createTimetableRouter } = await import("../src/Presentation/routes/timetable/timetableRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/timetable", createTimetableRouter(
    service as ITimetableService,
    pdfClient as TimetablePdfClient,
  ));
  return app;
}

const okPdfClient = {
  isEnabled: () => true,
  renderRoomOccupancy: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46]),
};

test("timetableGetRoomOccupancyPdf: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ buildRoomOccupancy: async () => ({ ok: true, value: sampleReport }) }, okPdfClient);

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf");

  assert.equal(res.status, 401);
});

test("timetableGetRoomOccupancyPdf: a student is rejected with 403", async () => {
  const app = await buildApp({ buildRoomOccupancy: async () => ({ ok: true, value: sampleReport }) }, okPdfClient);

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("timetableGetRoomOccupancyPdf: a faculty manager with no faculty is rejected with 403", async () => {
  const app = await buildApp({ buildRoomOccupancy: async () => ({ ok: true, value: sampleReport }) }, okPdfClient);

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf", {
    headers: { authorization: `Bearer ${facultyManagerToken(null)}` },
  });

  assert.equal(res.status, 403);
});

test("timetableGetRoomOccupancyPdf: a faculty manager gets the rendered PDF as 200", async () => {
  let receivedFacultyId: number | undefined;
  const app = await buildApp({
    buildRoomOccupancy: async (facultyId) => {
      receivedFacultyId = facultyId;
      return { ok: true, value: sampleReport };
    },
  }, okPdfClient);

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf", {
    headers: { authorization: `Bearer ${facultyManagerToken(2)}` },
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/pdf");
  // Scoped to the caller's own faculty, never a versionId-derived one.
  assert.equal(receivedFacultyId, 2);
});

test("timetableGetRoomOccupancyPdf: a version in another faculty surfaces as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    buildRoomOccupancy: async () => ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND),
  }, okPdfClient);

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf", {
    headers: { authorization: `Bearer ${facultyManagerToken(2)}` },
  });

  assert.equal(res.status, 404);
});

test("timetableGetRoomOccupancyPdf: a PDF-service failure is reported as 500, not a broken download", async () => {
  const app = await buildApp({ buildRoomOccupancy: async () => ({ ok: true, value: sampleReport }) }, {
    isEnabled: () => true,
    renderRoomOccupancy: async () => { throw new Error("pdf service down"); },
  });

  const res = await app.request("/timetable/versions/11/room-occupancy/pdf", {
    headers: { authorization: `Bearer ${facultyManagerToken(2)}` },
  });

  assert.equal(res.status, 500);
});

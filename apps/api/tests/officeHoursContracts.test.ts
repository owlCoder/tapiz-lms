import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IOfficeHoursService } from "../src/Domain/services/officeHours/IOfficeHoursService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(officeHoursService: Partial<IOfficeHoursService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createOfficeHoursRouter } = await import("../src/presentation/routes/officeHours/officeHoursRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/office-hours", createOfficeHoursRouter(officeHoursService as IOfficeHoursService));
  return app;
}

const sampleSlot = {
  id: 1,
  assistantId: 7,
  subjectId: 3,
  startsAt: new Date("2026-01-01T10:00:00.000Z"),
  endsAt: new Date("2026-01-01T11:00:00.000Z"),
  location: "Room 12",
  maxBookings: 5,
  isActive: true,
  notes: "",
  createdAt: new Date("2025-12-01T00:00:00.000Z"),
  bookingCount: 0,
};

const sampleBooking = {
  id: 1,
  slotId: 1,
  studentId: 9,
  status: "confirmed",
  note: "",
  bookedAt: new Date("2026-01-01T09:00:00.000Z"),
  cancelledAt: null,
  smer: null,
  indexNumber: null,
  enrollmentYear: null,
};

const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });

// ── Assistant routes ──────────────────────────────────────────────────────────

test("officeHoursCreateSlot: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ createSlot: async () => ({ ok: true, value: sampleSlot }) });

  const res = await app.request("/office-hours/slots", { method: "POST" });

  assert.equal(res.status, 401);
});

test("officeHoursCreateSlot: a student is rejected with 403", async () => {
  const app = await buildApp({ createSlot: async () => ({ ok: true, value: sampleSlot }) });

  const res = await app.request("/office-hours/slots", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ startsAt: "2026-01-01T10:00:00.000Z", endsAt: "2026-01-01T11:00:00.000Z" }),
  });

  assert.equal(res.status, 403);
});

test("officeHoursCreateSlot: an invalid body (endsAt before startsAt) is rejected with 400", async () => {
  const app = await buildApp({ createSlot: async () => ({ ok: true, value: sampleSlot }) });

  const res = await app.request("/office-hours/slots", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ startsAt: "2026-01-01T11:00:00.000Z", endsAt: "2026-01-01T10:00:00.000Z" }),
  });

  assert.equal(res.status, 400);
});

test("officeHoursCreateSlot: a schema-valid body from an assistant is created as 201", async () => {
  const app = await buildApp({ createSlot: async () => ({ ok: true, value: sampleSlot }) });

  const res = await app.request("/office-hours/slots", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, startsAt: "2026-01-01T10:00:00.000Z", endsAt: "2026-01-01T11:00:00.000Z" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; startsAt: string };
  assert.equal(body.id, 1);
  assert.equal(body.startsAt, "2026-01-01T10:00:00.000Z");
});

test("officeHoursListSlots: upcoming query preserves string true/false semantics", async () => {
  let receivedUpcoming: boolean | undefined;
  const app = await buildApp({
    listByAssistant: async (_assistantId, upcoming) => {
      receivedUpcoming = upcoming;
      return { ok: true, value: [sampleSlot] };
    },
  });

  const res = await app.request("/office-hours/slots?upcoming=false", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedUpcoming, false);
});

test("officeHoursListSlots: default upcoming (omitted query) is true", async () => {
  let receivedUpcoming: boolean | undefined;
  const app = await buildApp({
    listByAssistant: async (_assistantId, upcoming) => {
      receivedUpcoming = upcoming;
      return { ok: true, value: [] };
    },
  });

  const res = await app.request("/office-hours/slots", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedUpcoming, true);
});

test("officeHoursListSlots: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    listByAssistant: async () => ({ ok: true, value: [{ ...sampleSlot, maxBookings: "five" as never }] }),
  });

  const res = await app.request("/office-hours/slots", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("officeHoursSlotBookings: an invalid slotId param is rejected with 400", async () => {
  const app = await buildApp({ getSlotBookings: async () => ({ ok: true, value: [sampleBooking] }) });

  const res = await app.request("/office-hours/slots/not-a-number/bookings", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("officeHoursSlotBookings: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ getSlotBookings: async () => ({ ok: true, value: [sampleBooking] }) });

  const res = await app.request("/office-hours/slots/1/bookings", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("officeHoursSlotBookings: a not-owned/not-found slot surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getSlotBookings: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/office-hours/slots/1/bookings", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

test("officeHoursSlotBookings: the contract declares a 404 response (matches runtime SLOT_NOT_FOUND behavior)", async () => {
  const { getSlotBookingsContract } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  assert.ok(getSlotBookingsContract.responses[404], "getSlotBookingsContract must declare a 404 response");
});

test("officeHoursUpdateSlot: a schema-valid body returns the updated slot as 200", async () => {
  const app = await buildApp({ updateSlot: async () => ({ ok: true, value: { ...sampleSlot, location: "Room 99" } }) });

  const res = await app.request("/office-hours/slots/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, startsAt: "2026-01-01T10:00:00.000Z", endsAt: "2026-01-01T11:00:00.000Z", location: "Room 99" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { location: string };
  assert.equal(body.location, "Room 99");
});

test("officeHoursUpdateSlot: a not-found/not-owned slot surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ updateSlot: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/office-hours/slots/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, startsAt: "2026-01-01T10:00:00.000Z", endsAt: "2026-01-01T11:00:00.000Z" }),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

test("officeHoursUpdateSlot: the contract declares a 404 response (matches runtime SLOT_NOT_FOUND behavior)", async () => {
  const { updateSlotContract } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  assert.ok(updateSlotContract.responses[404], "updateSlotContract must declare a 404 response");
});

test("officeHoursDeleteSlot: a not-found/not-owned slot surfaces as 404 SLOT_NOT_FOUND", async () => {
  const app = await buildApp({ deleteSlot: async () => ({ ok: true, value: false }) });

  const res = await app.request("/office-hours/slots/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

test("officeHoursDeleteSlot: the contract declares a 404 response (matches runtime SLOT_NOT_FOUND behavior)", async () => {
  const { deleteSlotContract } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  assert.ok(deleteSlotContract.responses[404], "deleteSlotContract must declare a 404 response");
});

test("officeHoursDeleteSlot: a successful delete returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ deleteSlot: async () => ({ ok: true, value: true }) });

  const res = await app.request("/office-hours/slots/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Termin obrisan");
});

// ── Student routes ────────────────────────────────────────────────────────────

test("officeHoursBySubject: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listBySubjectForStudent: async () => ({ ok: true, value: [sampleSlot] }) });

  const res = await app.request("/office-hours/subject/3");

  assert.equal(res.status, 401);
});

test("officeHoursBySubject: an assistant is rejected with 403", async () => {
  const app = await buildApp({ listBySubjectForStudent: async () => ({ ok: true, value: [sampleSlot] }) });

  const res = await app.request("/office-hours/subject/3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("officeHoursBySubject: an invalid subjectId param is rejected with 400", async () => {
  const app = await buildApp({ listBySubjectForStudent: async () => ({ ok: true, value: [sampleSlot] }) });

  const res = await app.request("/office-hours/subject/not-a-number", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

test("officeHoursBySubject: a student gets a schema-valid list as 200", async () => {
  const app = await buildApp({ listBySubjectForStudent: async () => ({ ok: true, value: [sampleSlot] }) });

  const res = await app.request("/office-hours/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("officeHoursBookSlot: a schema-valid booking is created as 201", async () => {
  const app = await buildApp({ book: async () => ({ ok: true, value: sampleBooking }) });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ note: "see you there" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("officeHoursBookSlot: a not-found slot surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ book: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

test("officeHoursBookSlot: the contract declares a 404 response (matches runtime SLOT_NOT_FOUND behavior)", async () => {
  const { bookSlotContract } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  assert.ok(bookSlotContract.responses[404], "bookSlotContract must declare a 404 response");
});

test("officeHoursBookSlot: a full slot surfaces as 409 SLOT_FULL", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ book: async () => ErrCode(MessageCode.SLOT_FULL) });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 409);
});

test("officeHoursBookSlot: omitted note defaults to empty string", async () => {
  let receivedNote: string | undefined;
  const app = await buildApp({
    book: async (_studentId, _slotId, note) => {
      receivedNote = note;
      return { ok: true, value: sampleBooking };
    },
  });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 201);
  assert.equal(receivedNote, "");
});

test("officeHoursCancelBooking: a not-found registration surfaces as 404 REGISTRATION_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ cancelBooking: async () => ErrCode(MessageCode.REGISTRATION_NOT_FOUND) });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "REGISTRATION_NOT_FOUND");
});

test("officeHoursCancelBooking: the contract declares a 404 response (matches runtime REGISTRATION_NOT_FOUND behavior)", async () => {
  const { cancelBookingContract } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  assert.ok(cancelBookingContract.responses[404], "cancelBookingContract must declare a 404 response");
});

test("officeHoursCancelBooking: a successful cancel returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ cancelBooking: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/office-hours/slots/1/book", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Prijava otkazana");
});

test("officeHoursMyBookings: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getStudentBookings: async () => ({ ok: true, value: [sampleBooking] }) });

  const res = await app.request("/office-hours/my-bookings");

  assert.equal(res.status, 401);
});

test("officeHoursMyBookings: a student gets a schema-valid list with nullable fields and serialized dates", async () => {
  const app = await buildApp({ getStudentBookings: async () => ({ ok: true, value: [sampleBooking] }) });

  const res = await app.request("/office-hours/my-bookings", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; cancelledAt: string | null; bookedAt: string }>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.cancelledAt, null);
  assert.equal(body[0]?.bookedAt, "2026-01-01T09:00:00.000Z");
});

// ── Client targeting ──────────────────────────────────────────────────────────

test("officeHoursContractManifest: all 9 routes target android (student app + apps/android-admin)", async () => {
  const { officeHoursContractManifest } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  const androidRoutes = officeHoursContractManifest.routes.filter((c) => c.clientTargets.includes("android"));

  assert.equal(androidRoutes.length, 9);
  for (const route of androidRoutes) {
    assert.equal(route.security.type, "bearer");
  }
});

test("officeHoursContractManifest: student routes target android with student role", async () => {
  const { officeHoursContractManifest } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  const studentRoutes = officeHoursContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("student"),
  );

  assert.equal(studentRoutes.length, 4);
  for (const route of studentRoutes) {
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});

test("officeHoursContractManifest: assistant routes target android too (apps/android-admin)", async () => {
  const { officeHoursContractManifest } = await import("../src/presentation/contracts/officeHours/officeHoursContracts");

  const assistantRoutes = officeHoursContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("assistant"),
  );

  assert.equal(assistantRoutes.length, 5);
  for (const route of assistantRoutes) {
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});

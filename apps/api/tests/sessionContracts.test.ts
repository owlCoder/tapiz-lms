import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ISessionBaseService } from "../src/Domain/services/session/ISessionBaseService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(sessionService: Partial<ISessionBaseService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createSessionRouter } = await import("../src/presentation/routes/session/sessionRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/sessions", createSessionRouter(sessionService as ISessionBaseService));
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });

const sampleQrSession = {
  sessionId: 1,
  sessionNumber: 1,
  sessionType: "Računarske vežbe" as const,
  assistantId: 7,
  assistantName: "Ana Anić",
  qrDataUrl: "data:image/png;base64,abc",
  expiresAt: new Date("2026-01-01T10:00:00.000Z").toISOString(),
  expiresInSeconds: 120,
  rotateIntervalSeconds: 30,
};

const sampleSubject = {
  id: 3,
  name: "Algoritmi",
  code: "ALG1",
  academicYear: "2025/2026",
  sortOrder: 0,
  absenceThreshold: 5,
  sessionTypeLimits: {},
  isActive: true,
  allowSelfEnrollment: false,
  smer: "PR",
  createdAt: new Date("2025-09-01T00:00:00.000Z"),
  assistant_id: 7,
};

const sampleSession = {
  id: 1,
  sessionNumber: 1,
  qrToken: "tok-abc",
  qrExpiresAt: new Date("2026-01-01T10:00:00.000Z"),
  isActive: true,
  sessionType: "Računarske vežbe" as const,
  createdAt: new Date("2025-12-01T00:00:00.000Z"),
  subject: sampleSubject,
  assistant: { id: 7, firstName: "Ana", lastName: "Anić" },
};

// ── sessionRotate (POST /sessions/rotate/:id) ─────────────────────────────────

test("sessionRotate: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ rotateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/rotate/1", { method: "POST" });

  assert.equal(res.status, 401);
});

test("sessionRotate: a student is rejected with 403", async () => {
  const app = await buildApp({ rotateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("sessionRotate: an assistant gets a schema-valid QR payload as 200", async () => {
  const app = await buildApp({ rotateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { sessionId: number };
  assert.equal(body.sessionId, 1);
});

test("sessionRotate: the payload carries the resolved per-subject rotate interval", async () => {
  // The client no longer hardcodes a cadence — it drives its countdown from this field,
  // which the service resolves as (subject override ?? global default).
  const app = await buildApp({
    rotateQR: async () => ({ ok: true, value: { ...sampleQrSession, rotateIntervalSeconds: 15 } }),
  });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { rotateIntervalSeconds: number };
  assert.equal(body.rotateIntervalSeconds, 15);
});

test("sessionRotate: an out-of-bounds rotate interval is rejected by respond() as 500", async () => {
  // respond() validates against the contract, so a cadence outside 10..300s can never
  // reach a client even if a bug produced one upstream.
  const app = await buildApp({
    rotateQR: async () => ({ ok: true, value: { ...sampleQrSession, rotateIntervalSeconds: 2 } }),
  });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("sessionRotate: a not-found session surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ rotateQR: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

test("sessionRotate: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    rotateQR: async () => ({ ok: true, value: { ...sampleQrSession, sessionId: "one" as never } }),
  });

  const res = await app.request("/sessions/rotate/1", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── sessionGenerate (POST /sessions/generate) ─────────────────────────────────

test("sessionGenerate: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ generateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3 }),
  });

  assert.equal(res.status, 401);
});

test("sessionGenerate: a student is rejected with 403", async () => {
  const app = await buildApp({ generateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3 }),
  });

  assert.equal(res.status, 403);
});

test("sessionGenerate: omitted sessionNumber/sessionType default to 1 / 'Računarske vežbe'", async () => {
  let receivedNumber: number | undefined;
  let receivedType: string | undefined;
  const app = await buildApp({
    generateQR: async (_assistantId, _subjectId, sessionNumber, sessionType) => {
      receivedNumber = sessionNumber;
      receivedType = sessionType;
      return { ok: true, value: sampleQrSession };
    },
  });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3 }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedNumber, 1);
  assert.equal(receivedType, "Računarske vežbe");
});

test("sessionGenerate: explicit sessionNumber/sessionType are passed through (string-coerced subjectId/sessionNumber)", async () => {
  let receivedSubjectId: number | undefined;
  let receivedNumber: number | undefined;
  let receivedType: string | undefined;
  const app = await buildApp({
    generateQR: async (_assistantId, subjectId, sessionNumber, sessionType) => {
      receivedSubjectId = subjectId;
      receivedNumber = sessionNumber;
      receivedType = sessionType;
      return { ok: true, value: sampleQrSession };
    },
  });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: "3", sessionNumber: "2", sessionType: "Predavanja" }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedSubjectId, 3);
  assert.equal(receivedNumber, 2);
  assert.equal(receivedType, "Predavanja");
});

test("sessionGenerate: an invalid sessionType is rejected with 400 (schema enum)", async () => {
  const app = await buildApp({ generateQR: async () => ({ ok: true, value: sampleQrSession }) });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, sessionType: "Nepostojeci tip" }),
  });

  assert.equal(res.status, 400);
});

test("sessionGenerate: a subject not found surfaces as 404 SUBJECT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ generateQR: async () => ErrCode(MessageCode.SUBJECT_NOT_FOUND) });

  const res = await app.request("/sessions/generate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3 }),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SUBJECT_NOT_FOUND");
});

// ── sessionActive (GET /sessions/active) ──────────────────────────────────────

test("sessionActive: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getActiveBySubject: async () => ({ ok: true, value: [sampleQrSession] }) });

  const res = await app.request("/sessions/active?subjectId=3");

  assert.equal(res.status, 401);
});

test("sessionActive: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ getActiveBySubject: async () => ({ ok: true, value: [sampleQrSession] }) });

  const res = await app.request("/sessions/active?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ sessionId: number }>;
  assert.equal(body[0]?.sessionId, 1);
});

test("sessionActive: a missing subjectId query param is rejected with 400", async () => {
  const app = await buildApp({ getActiveBySubject: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/sessions/active", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── sessionStudent (GET /sessions/student) ────────────────────────────────────

test("sessionStudent: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getSessionsForStudent: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions/student?subjectId=3");

  assert.equal(res.status, 401);
});

test("sessionStudent: an assistant is rejected with 403", async () => {
  const app = await buildApp({ getSessionsForStudent: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions/student?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("sessionStudent: a student gets the trimmed projection (no qrToken/subject) as 200", async () => {
  const app = await buildApp({ getSessionsForStudent: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions/student?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<Record<string, unknown>>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.sessionNumber, 1);
  assert.equal(body[0]?.sessionType, "Računarske vežbe");
  assert.equal(body[0]?.isActive, true);
  assert.ok("createdAt" in (body[0] ?? {}));
  assert.ok(!("qrToken" in (body[0] ?? {})), "qrToken must not leak to students");
  assert.ok(!("subject" in (body[0] ?? {})), "subject must not leak to students");
});

test("sessionStudent: not enrolled surfaces as 403 NOT_ENROLLED", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getSessionsForStudent: async () => ErrCode(MessageCode.NOT_ENROLLED) });

  const res = await app.request("/sessions/student?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "NOT_ENROLLED");
});

// ── sessionList (GET /sessions/) ──────────────────────────────────────────────

test("sessionList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAllBySubject: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions?subjectId=3");

  assert.equal(res.status, 401);
});

test("sessionList: a student is rejected with 403", async () => {
  const app = await buildApp({ getAllBySubject: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("sessionList: an assistant gets the full Session (with nested subject) as 200", async () => {
  const app = await buildApp({ getAllBySubject: async () => ({ ok: true, value: [sampleSession] }) });

  const res = await app.request("/sessions?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; qrToken: string; subject: { id: number; name: string } }>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.qrToken, "tok-abc");
  assert.equal(body[0]?.subject?.id, 3);
  assert.equal(body[0]?.subject?.name, "Algoritmi");
});

test("sessionList: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAllBySubject: async () => ({ ok: true, value: [{ ...sampleSession, sessionNumber: "one" as never }] }),
  });

  const res = await app.request("/sessions?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── sessionDelete (DELETE /sessions/:id) ──────────────────────────────────────

test("sessionDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ deleteSession: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/sessions/1", { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("sessionDelete: a student is rejected with 403", async () => {
  const app = await buildApp({ deleteSession: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/sessions/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("sessionDelete: an assistant gets the preserved Serbian success message as 200", async () => {
  const app = await buildApp({ deleteSession: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/sessions/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Termin je uspešno obrisan");
});

test("sessionDelete: a not-found/not-owned session surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deleteSession: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/sessions/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

// ── sessionInvalidate (POST /sessions/invalidate) ─────────────────────────────

test("sessionInvalidate: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ deactivateSession: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/sessions/invalidate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1 }),
  });

  assert.equal(res.status, 401);
});

test("sessionInvalidate: a student is rejected with 403", async () => {
  const app = await buildApp({ deactivateSession: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/sessions/invalidate", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1 }),
  });

  assert.equal(res.status, 403);
});

test("sessionInvalidate: a string-coerced sessionId is passed through and returns the preserved Serbian message", async () => {
  let receivedSessionId: number | undefined;
  const app = await buildApp({
    deactivateSession: async (_assistantId, sessionId) => {
      receivedSessionId = sessionId;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/sessions/invalidate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: "1" }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedSessionId, 1);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "QR kod je poništen. Sesija je deaktivirana, prisustva su sačuvana.");
});

test("sessionInvalidate: a not-found/not-owned session surfaces as 404 SLOT_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deactivateSession: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/sessions/invalidate", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1 }),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

// ── Client targeting ──────────────────────────────────────────────────────────

test("sessionContractManifest: 4 of 7 routes target android (excludes sessionDelete, sessionGenerate, sessionInvalidate)", async () => {
  const { sessionContractManifest } = await import("../src/presentation/contracts/session/sessionContracts");

  const androidRoutes = sessionContractManifest.routes.filter((c) => c.clientTargets.includes("android"));
  const tsOnlyRoutes = sessionContractManifest.routes.filter((c) => !c.clientTargets.includes("android"));

  // sessionGenerate/sessionInvalidate are TS-only: their request bodies (subjectId/sessionNumber/
  // sessionId) are `z.union([number, numeric-string])` for legacy compat, which openapi-generator
  // turns into empty placeholder classes that always serialize to `{}` on Kotlin. Android keeps
  // calling these through the hand-written AssistantApi until that schema/codegen gap is fixed.
  assert.equal(androidRoutes.length, 4);
  assert.equal(tsOnlyRoutes.length, 3);
  assert.deepEqual(
    tsOnlyRoutes.map((c) => c.operationId).sort(),
    ["sessionDelete", "sessionGenerate", "sessionInvalidate"],
  );
});

test("sessionContractManifest: 6 routes are assistant-only, 1 (sessionStudent) is student-only", async () => {
  const { sessionContractManifest } = await import("../src/presentation/contracts/session/sessionContracts");

  const assistantRoutes = sessionContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("assistant"),
  );
  const studentRoutes = sessionContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("student"),
  );

  assert.equal(assistantRoutes.length, 6);
  assert.equal(studentRoutes.length, 1);
  assert.equal(studentRoutes[0]?.operationId, "sessionStudent");
});

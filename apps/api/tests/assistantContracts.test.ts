import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAssistantService } from "../src/Domain/services/assistant/IAssistantService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(assistantService: Partial<IAssistantService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAssistantRouter } = await import("../src/presentation/routes/assistant/assistantRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/assistants", createAssistantRouter(assistantService as IAssistantService));
  return app;
}

const sampleAssistants = [
  { id: 1, firstName: "Ana", lastName: "Anić", email: "ana@example.com" },
  { id: 2, firstName: "Bojan", lastName: "Bojić", email: "bojan@example.com" },
];

const assistantToken = (sub = 1) => signToken({ sub, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 5, email: "student@example.com", role: "student" });

test("assistantGetAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: sampleAssistants }) });

  const res = await app.request("/assistants");

  assert.equal(res.status, 401);
});

test("assistantGetAll: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: sampleAssistants }) });

  const res = await app.request("/assistants", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("assistantGetAll: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: sampleAssistants }) });

  const res = await app.request("/assistants", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; email: string }>;
  assert.equal(body.length, 2);
  assert.equal(body[0]?.email, "ana@example.com");
});

test("assistantGetAll: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAll: async () => ({ ok: true, value: [{ ...sampleAssistants[0], id: "x" as never }] }),
  });

  const res = await app.request("/assistants", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("assistantGetAll: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getAll: async () => Err("boom", 500) });

  const res = await app.request("/assistants", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("assistantUpdateMyInstitution: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ updateInstitution: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ facultyId: 3 }),
  });

  assert.equal(res.status, 401);
});

test("assistantUpdateMyInstitution: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ updateInstitution: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ facultyId: 3 }),
  });

  assert.equal(res.status, 403);
});

test("assistantUpdateMyInstitution: an assistant gets the existing Serbian message body as 200", async () => {
  let received: { id: number; data: unknown } | undefined;
  const app = await buildApp({
    updateInstitution: async (id, data) => {
      received = { id, data };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken(7)}`, "content-type": "application/json" },
    body: JSON.stringify({ universityId: 1, facultyId: 2, departmentId: null, chairId: null }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Institucionalna veza ažurirana");
  assert.equal(received?.id, 7);
  assert.deepEqual(received?.data, { universityId: 1, facultyId: 2, departmentId: null, chairId: null });
});

test("assistantUpdateMyInstitution: omitted fields default to null", async () => {
  let received: unknown;
  const app = await buildApp({
    updateInstitution: async (_id, data) => {
      received = data;
      return { ok: true, value: undefined };
    },
  });

  await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.deepEqual(received, { universityId: null, facultyId: null, departmentId: null, chairId: null });
});

test("assistantUpdateMyInstitution: a non-numeric universityId is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ updateInstitution: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ universityId: "not-a-number" }),
  });

  assert.equal(res.status, 400);
});

test("assistantUpdateMyInstitution: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ updateInstitution: async () => Err("Greška pri ažuriranju institucionalne veze", 500) });

  const res = await app.request("/assistants/me/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 500);
});

test("assistantContractManifest: both routes are typescript-only (no android target)", async () => {
  const { assistantContractManifest } = await import("../src/presentation/contracts/assistant/assistantContracts");

  assert.equal(assistantContractManifest.routes.length, 2);
  for (const route of assistantContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

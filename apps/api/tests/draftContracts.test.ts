import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IDraftService } from "../src/Domain/services/draft/IDraftService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(draftService: Partial<IDraftService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDraftRouter } = await import("../src/presentation/routes/draft/draftRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/drafts", createDraftRouter(draftService as IDraftService));
  return app;
}

const sampleDraft = {
  id: 1,
  entityType: "post",
  entityId: 5,
  assistantId: 7,
  subjectId: 3,
  content: { title: "Draft", body: "..." },
  updatedAt: "2026-01-01T00:00:00.000Z",
  expiresAt: "2026-01-08T00:00:00.000Z",
};

const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });

test("draftList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleDraft] }) });

  const res = await app.request("/drafts");

  assert.equal(res.status, 401);
});

test("draftList: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleDraft] }) });

  const res = await app.request("/drafts", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("draftList: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ list: async () => ({ ok: true, value: [sampleDraft] }) });

  const res = await app.request("/drafts", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("draftList: an invalid response shape (non-string entityType) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    list: async () => ({ ok: true, value: [{ ...sampleDraft, entityType: 123 as never }] }),
  });

  const res = await app.request("/drafts", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("draftSave: an invalid body (bad entityType enum) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ save: async () => ({ ok: true, value: sampleDraft }) });

  const res = await app.request("/drafts", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ entityType: "unknown", content: {} }),
  });

  assert.equal(res.status, 400);
});

test("draftSave: a schema-valid body from an assistant is saved as 200", async () => {
  const app = await buildApp({ save: async () => ({ ok: true, value: sampleDraft }) });

  const res = await app.request("/drafts", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ entityType: "post", content: { title: "x" } }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("draftSave: entityId of 0 is rejected with 400 (body schema requires a positive entityId or null/omitted)", async () => {
  const app = await buildApp({ save: async () => ({ ok: true, value: sampleDraft }) });

  const res = await app.request("/drafts", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ entityType: "post", entityId: 0, content: { title: "x" } }),
  });

  assert.equal(res.status, 400);
});

test("draftSave: omitting entityId normalizes to null before reaching the service (new-entity draft)", async () => {
  let receivedEntityId: number | null | undefined;
  const app = await buildApp({
    save: async (_assistantId, _entityType, entityId) => {
      receivedEntityId = entityId;
      return { ok: true, value: sampleDraft };
    },
  });

  const res = await app.request("/drafts", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ entityType: "post", content: { title: "x" } }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedEntityId, null);
});

test("draftGet: an unknown entityType is rejected with 400 carrying the UNKNOWN_ENTITY_TYPE code", async () => {
  const app = await buildApp({ get: async () => ({ ok: true, value: sampleDraft }) });

  const res = await app.request("/drafts/bogus", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "UNKNOWN_ENTITY_TYPE");
});

test("draftGet: a valid entityType with no existing draft returns null as 200", async () => {
  const app = await buildApp({ get: async () => ({ ok: true, value: null }) });

  const res = await app.request("/drafts/post", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("draftGet: entityId query param of 0 (default) resolves to null, not 0", async () => {
  let receivedEntityId: number | null | undefined;
  const app = await buildApp({
    get: async (_assistantId, _entityType, entityId) => {
      receivedEntityId = entityId;
      return { ok: true, value: null };
    },
  });

  const res = await app.request("/drafts/post", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedEntityId, null);
});

test("draftGet: an explicit entityId query param is forwarded to the service", async () => {
  let receivedEntityId: number | null | undefined;
  const app = await buildApp({
    get: async (_assistantId, _entityType, entityId) => {
      receivedEntityId = entityId;
      return { ok: true, value: sampleDraft };
    },
  });

  const res = await app.request("/drafts/post?entityId=5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedEntityId, 5);
});

test("draftGet: a schema-valid existing draft is returned as 200", async () => {
  const app = await buildApp({ get: async () => ({ ok: true, value: sampleDraft }) });

  const res = await app.request("/drafts/post?entityId=5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("draftGet: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ get: async () => ({ ok: true, value: null }) });

  const res = await app.request("/drafts/post");

  assert.equal(res.status, 401);
});

test("draftDelete: an unknown entityType is rejected with 400 carrying the UNKNOWN_ENTITY_TYPE code", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/drafts/bogus", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "UNKNOWN_ENTITY_TYPE");
});

test("draftDelete: a schema-valid delete returns the preserved `{ message }` body", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/drafts/post", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Nacrt obrisan");
});

test("draftDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/drafts/post", { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("draftDelete: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ delete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/drafts/post", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

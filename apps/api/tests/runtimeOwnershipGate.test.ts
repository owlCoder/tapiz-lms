import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import { createRuntimeOwnershipGate } from "../src/presentation/middleware/runtimeOwnershipGate";

function buildApp(isWriteAuthoritative: boolean): Hono {
  const app = new Hono();
  app.use("*", createRuntimeOwnershipGate({ isWriteAuthoritative }));
  app.post("/api/attendance/flush", (c) => c.json({ ok: true }));
  app.get("/api/health", (c) => c.json({ status: "ok" }));
  app.get("/api/openapi.json", (c) => c.json({ openapi: "3.0.0" }));
  return app;
}

test("write-authoritative: mutating route reaches the real handler", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/attendance/flush", { method: "POST" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("write-authoritative: health still normal", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/health");
  assert.equal(res.status, 200);
});

test("standby: mutating route returns 503 RUNTIME_STANDBY", async () => {
  const app = buildApp(false);
  const res = await app.request("/api/attendance/flush", { method: "POST" });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, "RUNTIME_STANDBY");
});

test("standby: health stays reachable", async () => {
  const app = buildApp(false);
  const res = await app.request("/api/health");
  assert.equal(res.status, 200);
});

test("standby: openapi.json stays reachable", async () => {
  const app = buildApp(false);
  const res = await app.request("/api/openapi.json");
  assert.equal(res.status, 200);
});

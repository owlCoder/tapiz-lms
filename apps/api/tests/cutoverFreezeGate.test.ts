import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import { createCutoverFreezeGate } from "../src/presentation/middleware/cutoverFreezeGate";

function buildApp(frozen: boolean): Hono {
  const app = new Hono();
  app.use("*", createCutoverFreezeGate({ frozen }));
  app.post("/api/attendance/flush", (c) => c.json({ ok: true }));
  app.post("/api/knowledge/flush", (c) => c.json({ ok: true }));
  app.post("/api/students", (c) => c.json({ ok: true }));
  app.get("/api/health", (c) => c.json({ status: "ok" }));
  return app;
}

const CRON_SECRET = "test-cron-secret";

test.beforeEach(() => {
  process.env.CRON_SECRET = CRON_SECRET;
});

test("not frozen: ordinary mutating route passes through", async () => {
  const app = buildApp(false);
  const res = await app.request("/api/students", { method: "POST" });
  assert.equal(res.status, 200);
});

test("frozen: ordinary mutating route returns 503 CUTOVER_FREEZE", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/students", { method: "POST" });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, "CUTOVER_FREEZE");
});

test("frozen: attendance flush with valid CRON_SECRET still succeeds", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/attendance/flush", {
    method: "POST",
    headers: { authorization: `Bearer ${CRON_SECRET}` },
  });
  assert.equal(res.status, 200);
});

test("frozen: knowledge flush with valid CRON_SECRET still succeeds", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/knowledge/flush", {
    method: "POST",
    headers: { authorization: `Bearer ${CRON_SECRET}` },
  });
  assert.equal(res.status, 200);
});

test("frozen: attendance flush WITHOUT a valid CRON_SECRET is still blocked", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/attendance/flush", { method: "POST" });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, "CUTOVER_FREEZE");
});

test("frozen: health stays reachable", async () => {
  const app = buildApp(true);
  const res = await app.request("/api/health");
  assert.equal(res.status, 200);
});

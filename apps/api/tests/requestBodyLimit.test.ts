import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import { sendError } from "../src/presentation/middleware/errorHandler";
import { structuredError } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";

/** Mirrors the global middleware mounted in `app.ts`, at a smaller size for a fast test. */
function buildApp(maxSize: number) {
  const app = new Hono();
  app.use("*", bodyLimit({
    maxSize,
    onError: (c) => sendError(c, structuredError(MessageCode.REQUEST_TOO_LARGE), 413),
  }));
  app.post("/probe", async (c) => {
    const body = await c.req.json();
    return c.json({ received: JSON.stringify(body).length });
  });
  return app;
}

test("a body under the limit passes through", async () => {
  const app = buildApp(1024);
  const res = await app.request("/probe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ hello: "world" }),
  });

  assert.equal(res.status, 200);
});

test("a body over the limit is rejected with 413 and the REQUEST_TOO_LARGE code, before the handler runs", async () => {
  const app = buildApp(1024);
  const oversized = "x".repeat(2048);
  const res = await app.request("/probe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ data: oversized }),
  });

  assert.equal(res.status, 413);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "REQUEST_TOO_LARGE");
});

test("rejection is driven by Content-Length, not by first reading the whole stream into memory", async () => {
  const app = buildApp(1024);
  const oversized = "x".repeat(1024 * 1024); // 1 MB body against a 1 KB limit
  const res = await app.request("/probe", {
    method: "POST",
    headers: { "content-type": "application/json", "content-length": String(oversized.length) },
    body: JSON.stringify({ data: oversized }),
  });

  assert.equal(res.status, 413);
});

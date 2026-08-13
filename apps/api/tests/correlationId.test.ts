import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";

import { correlationId, CORRELATION_ID_HEADER } from "../src/presentation/middleware/correlationId";
import { getCorrelationId } from "../src/Infrastructure/logging/requestContext";

function buildApp() {
  const app = new Hono();
  app.use("*", correlationId);
  app.get("/probe", (c) =>
    c.json({
      fromContext: c.get("correlationId"),
      fromAsyncStore: getCorrelationId(),
    }),
  );
  return app;
}

test("generates a correlation id when none is provided and echoes it back", async () => {
  const res = await buildApp().request("/probe");
  const echoed = res.headers.get(CORRELATION_ID_HEADER);

  assert.ok(echoed, "response carries the correlation id header");
  const body = (await res.json()) as { fromContext: string; fromAsyncStore: string };
  assert.equal(body.fromContext, echoed, "context value matches echoed header");
  assert.equal(body.fromAsyncStore, echoed, "async store exposes the same id to the logger");
  // crypto.randomUUID() shape
  assert.match(echoed!, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
});

test("preserves an inbound x-request-id header", async () => {
  const res = await buildApp().request("/probe", {
    headers: { "x-request-id": "req-abc-123" },
  });

  assert.equal(res.headers.get(CORRELATION_ID_HEADER), "req-abc-123");
  const body = (await res.json()) as { fromContext: string };
  assert.equal(body.fromContext, "req-abc-123");
});

test("falls back to x-correlation-id header when x-request-id is absent", async () => {
  const res = await buildApp().request("/probe", {
    headers: { "x-correlation-id": "corr-999" },
  });

  assert.equal(res.headers.get(CORRELATION_ID_HEADER), "corr-999");
});

test("replaces unsafe or oversized inbound ids instead of reflecting them into logs and headers", async () => {
  for (const incoming of ["contains spaces", "x".repeat(129)]) {
    const res = await buildApp().request("/probe", {
      headers: { "x-request-id": incoming },
    });
    const echoed = res.headers.get(CORRELATION_ID_HEADER);
    assert.ok(echoed);
    assert.notEqual(echoed, incoming);
    assert.match(echoed, /^[0-9a-f-]{36}$/);
  }
});

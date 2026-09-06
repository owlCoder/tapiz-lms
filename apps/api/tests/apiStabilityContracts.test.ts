import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { buildOpenApiDocument } from "../src/presentation/openapi/buildOpenApiDocument";
import { errorEnvelopeSchema } from "../src/presentation/contracts/envelopes";
import { correlationId } from "../src/presentation/middleware/correlationId";
import { errorHandler, sendError } from "../src/presentation/middleware/errorHandler";
import { structuredError } from "../src/shared/result";

test("contract freeze: auth, subject and resourceBooking operations are documented with correlation headers", () => {
  const document = buildOpenApiDocument("test", "/api") as {
    paths: Record<string, Record<string, { operationId?: string; responses?: Record<string, { headers?: Record<string, unknown> }> }>>;
  };
  const operations = Object.values(document.paths).flatMap((path) => Object.values(path));
  const operationIds = new Set(operations.map((operation) => operation.operationId));

  for (const operationId of ["authLogin", "subjectGetMy", "resourceBookingListRooms"]) {
    assert.ok(operationIds.has(operationId), `${operationId} is present in the frozen OpenAPI document`);
  }

  const resourceBookingOperation = operations.find((operation) => operation.operationId === "resourceBookingListRooms");
  assert.ok(resourceBookingOperation?.responses?.["503"], "runtime-gated resourceBooking documents 503");
  assert.ok(resourceBookingOperation.responses["503"].headers?.["X-Request-ID"]);
});

test("error envelope: structured and generic errors preserve compatibility and include requestId", async () => {
  const app = new Hono();
  app.use("*", correlationId);
  app.onError(errorHandler);
  app.get("/structured", () => {
    throw new HTTPException(401, {
      message: "legacy message",
      cause: structuredError("INVALID_CREDENTIALS"),
    });
  });
  app.get("/generic", (c) => sendError(c, "legacy message", 400));

  for (const path of ["/structured", "/generic"]) {
    const res = await app.request(path, { headers: { "x-request-id": "contract-test-1" } });
    assert.equal(res.headers.get("x-request-id"), "contract-test-1");
    const body = await res.json();
    assert.ok(errorEnvelopeSchema.safeParse(body).success, `${path} matches the error envelope`);
    assert.equal(body.requestId, "contract-test-1");
    assert.equal(body.message, path === "/structured" ? "Invalid email or password" : "legacy message");
  }
});

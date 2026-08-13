import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { DigestRunCadence } from "../src/Domain/models/DigestCadence";

process.env.CRON_SECRET = "cron-test-secret";

/**
 * `POST /reports/digest/run?cadence=…` (#71) — a CRON-secret route, which is one of the documented
 * exceptions to the contract-first rule, so it is tested directly like `weeklyDigestCronRoutes`.
 */

const AUTH = { authorization: `Bearer ${process.env.CRON_SECRET}` };

async function buildApp(
  sendDigests: (cadence: DigestRunCadence) => Promise<unknown>,
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createDigestCronRouter } = await import("../src/presentation/routes/report/digestCronRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/reports", createDigestCronRouter({ sendDigests } as never));
  return app;
}

function okResult(cadence: DigestRunCadence) {
  return {
    ok: true as const,
    value: { cadence, staffSent: 2, staffFailed: 0, studentsSent: 3, studentsFailed: 1 },
  };
}

test("digest cron: a daily run is dispatched with the daily cadence", async () => {
  const seen: DigestRunCadence[] = [];
  const app = await buildApp(async (cadence) => {
    seen.push(cadence);
    return okResult(cadence);
  });

  const res = await app.request("/reports/digest/run?cadence=daily", { method: "POST", headers: AUTH });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, ["daily"]);
  assert.deepEqual(await res.json(), {
    cadence: "daily",
    staffSent: 2,
    staffFailed: 0,
    studentsSent: 3,
    studentsFailed: 1,
  });
});

test("digest cron: a weekly run is dispatched with the weekly cadence", async () => {
  const seen: DigestRunCadence[] = [];
  const app = await buildApp(async (cadence) => {
    seen.push(cadence);
    return okResult(cadence);
  });

  const res = await app.request("/reports/digest/run?cadence=weekly", { method: "POST", headers: AUTH });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, ["weekly"]);
});

test("digest cron: an unknown cadence is rejected with 400 and never reaches the service", async () => {
  let called = false;
  const app = await buildApp(async (cadence) => {
    called = true;
    return okResult(cadence);
  });

  const res = await app.request("/reports/digest/run?cadence=hourly", { method: "POST", headers: AUTH });

  assert.equal(res.status, 400);
  assert.equal(called, false);
});

test("digest cron: a missing cadence is rejected with 400 — the schedule must be explicit", async () => {
  const app = await buildApp(async (cadence) => okResult(cadence));

  const res = await app.request("/reports/digest/run", { method: "POST", headers: AUTH });

  assert.equal(res.status, 400);
});

test("digest cron: without the CRON secret the run is rejected with 401", async () => {
  let called = false;
  const app = await buildApp(async (cadence) => {
    called = true;
    return okResult(cadence);
  });

  const res = await app.request("/reports/digest/run?cadence=daily", { method: "POST" });

  assert.equal(res.status, 401);
  assert.equal(called, false);
});

test("digest cron: a wrong CRON secret is rejected with 401", async () => {
  const app = await buildApp(async (cadence) => okResult(cadence));

  const res = await app.request("/reports/digest/run?cadence=daily", {
    method: "POST",
    headers: { authorization: "Bearer not-the-secret" },
  });

  assert.equal(res.status, 401);
});

test("digest cron: a service error surfaces as a non-200 rather than a silent success", async () => {
  const app = await buildApp(async () => ({
    ok: false as const,
    error: "Greška pri slanju izveštaja",
    statusCode: 500,
  }));

  const res = await app.request("/reports/digest/run?cadence=weekly", { method: "POST", headers: AUTH });

  assert.equal(res.status, 500);
});

test("digest cron: the response is sent only after the run resolves — nothing may be left in flight", async () => {
  // Vercel freezes the function once the response is sent, so a fire-and-forget send would simply
  // not be delivered. Proven here by resolving the service late and asserting the body reflects it.
  let finished = false;
  const app = await buildApp(async (cadence) => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    finished = true;
    return okResult(cadence);
  });

  const res = await app.request("/reports/digest/run?cadence=daily", { method: "POST", headers: AUTH });

  assert.equal(finished, true, "the handler must await the full run before responding");
  assert.equal(res.status, 200);
});

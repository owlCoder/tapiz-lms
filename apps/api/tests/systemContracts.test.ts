import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type Redis from "ioredis";
import type { IMaintenanceService, MaintenanceState } from "../src/Domain/services/maintenance/IMaintenanceService";

process.env.JWT_SECRET = "test-secret";
// Force a fast, deterministic DB connection failure instead of hanging on an
// unreachable default host/port — healthFull/healthReady's existing try/catch
// branches already treat a connection failure as `dbStatus: "error"`, which is
// exactly the "unhealthy" branch these tests exercise.
process.env.DB_HOST = "127.0.0.1";
process.env.DB_PORT = "1";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

/** Response shape of `maintenanceStatus`/`maintenanceStart` — active state plus the announced window. */
interface MaintenanceStatusBody {
  isActive: boolean;
  expiresAt: number | null;
  activatedBy: number | null;
  scheduledStartAt: number | null;
  scheduledDurationMinutes: number | null;
  scheduledMessage: string | null;
}

const superAdminToken = () => signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
const assistantToken = () => signToken({ sub: 2, email: "assistant@example.com", role: "assistant" });

// Minimal scripted fake of the subset of ioredis used by checkValkey/getOrSet.
interface FakeRedis {
  ping: () => Promise<string>;
  get: (key: string) => Promise<string | null>;
  set: (...args: unknown[]) => Promise<string | null>;
  setex: (key: string, ttl: number, value: string) => Promise<"OK">;
  del: (...keys: string[]) => Promise<number>;
}

function fakeRedis(overrides: Partial<FakeRedis> = {}): FakeRedis {
  return {
    ping: async () => "PONG",
    get: async () => null,
    set: async () => "OK",
    setex: async () => "OK",
    del: async () => 1,
    ...overrides,
  };
}

const silentLogger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

beforeEach(async () => {
  const { setAppLogger } = await import("../src/Infrastructure/logging/appLogger");
  setAppLogger(silentLogger);
});

afterEach(async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(null);
});

async function buildHealthApp(healthStatusService?: { getSnapshot: () => Promise<unknown> }) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createHealthRouter } = await import("../src/presentation/routes/system/healthRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/health", createHealthRouter(undefined, healthStatusService as never));
  return app;
}

async function buildMaintenanceApp(maintenanceService: Partial<IMaintenanceService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createMaintenanceRouter } = await import("../src/presentation/routes/system/maintenanceRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/maintenance", createMaintenanceRouter(maintenanceService as IMaintenanceService));
  return app;
}

/**
 * Reproduces `app.ts`'s exact registration order for the `/health` mount point: the public
 * alias (`app.get("/health", ...)`) registered BEFORE `app.route("/health", routers.health)`.
 * This is not the full DI-wired app (no container/other domains) — just enough of `app.ts`'s
 * ordering to prove the alias really does shadow `createHealthRouter()`'s `GET /` (the
 * `healthFull` contract) at the real `GET /api/health` path, so this precedence never regresses
 * silently. See `app.ts` lines ~46-52 and `healthFullContract`'s doc comment in
 * `systemContracts.ts`.
 */
async function buildAppWithHealthAlias() {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createHealthRouter } = await import("../src/presentation/routes/system/healthRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.get("/health", (c) =>
    c.json({ status: "ok", service: "tapiz-rest-api", timestamp: new Date().toISOString() }),
  );
  app.route("/health", createHealthRouter());
  return app;
}

// ---- health: /live ----

test("healthLive: is public (no auth) and returns the exact legacy shape", async () => {
  const app = await buildHealthApp();

  const res = await app.request("/health/live");

  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string; timestamp: string };
  assert.equal(body.status, "ok");
  assert.equal(typeof body.timestamp, "string");
});

// ---- health: /ready ----

test("healthReady: is public (no auth)", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(fakeRedis() as unknown as Redis);
  const app = await buildHealthApp();

  const res = await app.request("/health/ready");

  // DB_HOST/DB_PORT are unreachable in this test env -> dbStatus "error" -> 503,
  // but the important assertion here is that no auth was required to get a response at all.
  assert.ok(res.status === 200 || res.status === 503);
});

test("healthReady: DB unreachable -> unhealthy, 503, schema-valid body", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(fakeRedis() as unknown as Redis);
  const app = await buildHealthApp();

  const res = await app.request("/health/ready");

  assert.equal(res.status, 503);
  const body = (await res.json()) as { status: string; database: { status: string }; cache: { status: string } };
  assert.equal(body.status, "unhealthy");
  assert.equal(body.database.status, "error");
  assert.equal(body.cache.status, "connected");
});

test("healthReady: Valkey down -> cache.status 'error' but probe still reports DB-only health (not failed by cache alone)", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(fakeRedis({ ping: async () => { throw new Error("ECONNREFUSED"); } }) as unknown as Redis);
  const app = await buildHealthApp();

  const res = await app.request("/health/ready");

  const body = (await res.json()) as { cache: { status: string; latency_ms: number | null } };
  assert.equal(body.cache.status, "error");
  assert.equal(body.cache.latency_ms, null);
  // Readiness is DB-only by design (see healthRoutes.ts) -> status here mirrors DB only, still 503
  // in this test env because DB is also unreachable, but the response shape must stay schema-valid.
  assert.equal(res.status, 503);
});

test("healthStatus: is public, returns a complete snapshot, and keeps 200 for degraded dependencies", async () => {
  const app = await buildHealthApp({
    getSnapshot: async () => ({
      overall: "degraded",
      checkedAt: "2026-08-08T10:15:00.000Z",
      staleAfterSeconds: 180,
      components: {
        api: { status: "operational", checkMode: "request", detailCode: "responding" },
        database: { status: "operational", checkMode: "readiness", detailCode: "connected" },
        cache: { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" },
        email: { status: "operational", checkMode: "readiness", detailCode: "smtp_reachable" },
        storage: { status: "operational", checkMode: "readiness", detailCode: "provider_reachable" },
        pdf: { status: "operational", checkMode: "liveness", detailCode: "service_responding" },
        excel: { status: "unavailable", checkMode: "liveness", detailCode: "service_unreachable" },
        calendar: { status: "operational", checkMode: "built_in", detailCode: "local_ics_export" },
      },
    }),
  });

  const res = await app.request("/health/status");
  assert.equal(res.status, 200);
  const body = await res.json() as { overall: string; components: Record<string, { status: string }> };
  assert.equal(body.overall, "degraded");
  assert.equal(body.components.excel.status, "unavailable");
  assert.equal(Object.keys(body.components).length, 8);
});

test("health routes: readiness and status share the production integration-health service boundary", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { IntegrationHealthService } = await import("../src/Application/services/system/IntegrationHealthService");
  setValkeyClient(fakeRedis() as unknown as Redis);

  const service = new IntegrationHealthService({
    probe: { check: async () => ({ status: "operational", checkMode: "readiness", detailCode: "connected" }) },
    checkDatabase: async () => {},
    checkCache: async () => false,
    now: () => new Date("2026-08-13T10:00:00.000Z"),
  });
  const app = await buildHealthApp(service);

  const ready = await app.request("/health/ready");
  assert.equal(ready.status, 200);
  const readyBody = await ready.json() as { database: { status: string }; cache: { status: string } };
  assert.equal(readyBody.database.status, "connected");
  assert.equal(readyBody.cache.status, "error");

  const status = await app.request("/health/status");
  assert.equal(status.status, 200);
  const statusBody = await status.json() as { overall: string; components: { database: { status: string }; cache: { status: string } } };
  assert.equal(statusBody.overall, "degraded");
  assert.equal(statusBody.components.database.status, "operational");
  assert.equal(statusBody.components.cache.status, "degraded");
});

// ---- health: / (full) ----

test("healthFull: without a bearer token is rejected with 401", async () => {
  const app = await buildHealthApp();

  const res = await app.request("/health");

  assert.equal(res.status, 401);
});

test("healthFull: a non-super_admin role is rejected with 403", async () => {
  const app = await buildHealthApp();

  const res = await app.request("/health", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("healthFull: super_admin gets a schema-valid full health payload as 200", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(fakeRedis() as unknown as Redis);
  const app = await buildHealthApp();

  const res = await app.request("/health", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    status: string;
    service: string;
    database: { status: string; pool: { total: number; active: number } };
    flush: Record<string, { lastRun: string | null; stale: boolean }>;
    node: { version: string; platform: string; arch: string };
    memory: { rss_mb: number };
    system: { cpu_load_avg: number[] };
  };
  assert.equal(body.service, "tapiz-rest-api");
  assert.equal(body.database.status, "error"); // unreachable DB_HOST/DB_PORT in this test env
  assert.equal(body.status, "unhealthy");
  assert.deepEqual(body.flush, { attendance: { lastRun: null, stale: false }, "quiz-submit": { lastRun: null, stale: false } });
  assert.equal(typeof body.node.version, "string");
  assert.equal(typeof body.memory.rss_mb, "number");
  assert.equal(body.system.cpu_load_avg.length, 3);
});

// ---- health: real app.ts mount order — the public alias shadows healthFull ----
//
// `app.ts` registers `app.get("/health", ...)` (a trivial public alias) BEFORE
// `app.route("/health", routers.health)`. In a live app, `GET /api/health` therefore never
// reaches `createHealthRouter()`'s `GET /` (the `healthFull` contract, super_admin-only) — Hono
// resolves to whichever handler was registered first for a matching path. These tests reproduce
// that exact ordering (see `buildAppWithHealthAlias`) to prove it explicitly, so the shadowing
// behavior — and therefore `healthFullContract`'s exclusion from `healthContractManifest` — never
// regresses silently.

test("app.ts mount order: GET /api/health hits the public alias, NOT healthFull — no auth required", async () => {
  const app = await buildAppWithHealthAlias();

  const res = await app.request("/health");

  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string; service: string; timestamp: string };
  assert.equal(body.status, "ok");
  assert.equal(body.service, "tapiz-rest-api");
  assert.equal(typeof body.timestamp, "string");
  // The alias body has exactly 3 keys (status/service/timestamp) — none of healthFull's
  // super_admin-only fields (database/cache/flush/node/memory/system) are present, confirming
  // this is the alias response, not a coincidentally-401'd healthFull response.
  assert.deepEqual(Object.keys(body).sort(), ["service", "status", "timestamp"]);
});

test("app.ts mount order: GET /api/health with a super_admin bearer token STILL hits the public alias (proves shadowing, not a lucky pass-through)", async () => {
  const app = await buildAppWithHealthAlias();

  const res = await app.request("/health", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  // If healthFull were reachable here, a super_admin token would yield the full diagnostic
  // payload (database/cache/flush/...). Getting the alias's minimal 3-key body instead proves
  // the alias — not the contract route — is what actually answers this path.
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.deepEqual(Object.keys(body).sort(), ["service", "status", "timestamp"]);
});

test("app.ts mount order: healthFull (sub-router GET /) is genuinely unreachable through the real app — even GET /health/ 404s, it does not fall through to the auth gate", async () => {
  const app = await buildAppWithHealthAlias();

  // Confirms the shadowing is total for this path, not partial: Hono's exact-path match means
  // "/health" is fully claimed by the alias (verified above), and "/health/" is simply a
  // different path that the alias never registered and the sub-router's "/" route does not
  // match either — it 404s rather than reaching healthFull's auth gate. There is no URL through
  // the real app that reaches the contract route at all, which is exactly why it must stay out
  // of `healthContractManifest`/`MANIFESTS`.
  const res = await app.request("/health/");

  assert.equal(res.status, 404);
});

// ---- maintenance: /status ----

test("maintenanceStatus: is public (no auth) and returns inactive shape when no state exists", async () => {
  const app = await buildMaintenanceApp({ getState: async () => null, getScheduled: async () => null });

  const res = await app.request("/maintenance/status");

  assert.equal(res.status, 200);
  const body = (await res.json()) as MaintenanceStatusBody;
  assert.deepEqual(body, {
    isActive: false,
    expiresAt: null,
    activatedBy: null,
    scheduledStartAt: null,
    scheduledDurationMinutes: null,
    scheduledMessage: null,
  });
});

test("maintenanceStatus: returns active shape with expiresAt/activatedBy when state exists", async () => {
  const state: MaintenanceState = { expiresAt: 1234567890, activatedBy: 7 };
  const app = await buildMaintenanceApp({ getState: async () => state, getScheduled: async () => null });

  const res = await app.request("/maintenance/status");

  assert.equal(res.status, 200);
  const body = (await res.json()) as MaintenanceStatusBody;
  assert.deepEqual(body, {
    isActive: true,
    expiresAt: 1234567890,
    activatedBy: 7,
    scheduledStartAt: null,
    scheduledDurationMinutes: null,
    scheduledMessage: null,
  });
});

test("maintenanceStatus: surfaces a pending scheduled window alongside the active-state fields", async () => {
  const app = await buildMaintenanceApp({
    getState: async () => null,
    getScheduled: async () => ({
      scheduledStartAt: 1234567890,
      scheduledDurationMinutes: 45,
      message: "Planirano održavanje",
      scheduledBy: 3,
    }),
  });

  const res = await app.request("/maintenance/status");

  assert.equal(res.status, 200);
  const body = (await res.json()) as MaintenanceStatusBody;
  assert.deepEqual(body, {
    isActive: false,
    expiresAt: null,
    activatedBy: null,
    scheduledStartAt: 1234567890,
    scheduledDurationMinutes: 45,
    scheduledMessage: "Planirano održavanje",
  });
});

// ---- maintenance: /start ----

test("maintenanceStart: without a bearer token is rejected with 401", async () => {
  const app = await buildMaintenanceApp({
    start: async () => ({ expiresAt: 1, activatedBy: 1 }),
  });

  const res = await app.request("/maintenance/start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ durationMinutes: 30 }),
  });

  assert.equal(res.status, 401);
});

test("maintenanceStart: a non-super_admin role is rejected with 403", async () => {
  const app = await buildMaintenanceApp({
    start: async () => ({ expiresAt: 1, activatedBy: 1 }),
  });

  const res = await app.request("/maintenance/start", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ durationMinutes: 30 }),
  });

  assert.equal(res.status, 403);
});

test("maintenanceStart: an invalid body (durationMinutes out of range) is rejected with 400", async () => {
  const app = await buildMaintenanceApp({
    start: async () => ({ expiresAt: 1, activatedBy: 1 }),
  });

  const res = await app.request("/maintenance/start", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ durationMinutes: 999 }),
  });

  assert.equal(res.status, 400);
});

test("maintenanceStart: super_admin with a valid body activates maintenance, 201, passes durationMinutes + activatedBy=sub", async () => {
  let received: { durationMinutes: number; activatedBy: number } | undefined;
  const app = await buildMaintenanceApp({
    start: async (durationMinutes, activatedBy) => {
      received = { durationMinutes, activatedBy };
      return { expiresAt: 999999, activatedBy };
    },
  });

  const res = await app.request("/maintenance/start", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ durationMinutes: 15 }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as MaintenanceStatusBody;
  // `start()` activates immediately, so the announced-window fields are always null here.
  assert.deepEqual(body, {
    isActive: true,
    expiresAt: 999999,
    activatedBy: 1,
    scheduledStartAt: null,
    scheduledDurationMinutes: null,
    scheduledMessage: null,
  });
  assert.deepEqual(received, { durationMinutes: 15, activatedBy: 1 });
});

// ---- maintenance: /stop ----

test("maintenanceStop: without a bearer token is rejected with 401", async () => {
  const app = await buildMaintenanceApp({ stop: async () => {} });

  const res = await app.request("/maintenance/stop", { method: "POST" });

  assert.equal(res.status, 401);
});

test("maintenanceStop: a non-super_admin role is rejected with 403", async () => {
  const app = await buildMaintenanceApp({ stop: async () => {} });

  const res = await app.request("/maintenance/stop", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("maintenanceStop: super_admin deactivates maintenance and gets the exact legacy {isActive:false} shape", async () => {
  let called = false;
  const app = await buildMaintenanceApp({
    stop: async () => { called = true; },
  });

  const res = await app.request("/maintenance/stop", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { isActive: boolean };
  assert.deepEqual(body, { isActive: false });
  assert.equal(called, true);
});

// ---- manifest sanity ----

test("systemContracts: healthContractManifest contains the three reachable public routes — healthFull is deliberately excluded", async () => {
  const { healthContractManifest } = await import("../src/presentation/contracts/system/systemContracts");

  const byId = Object.fromEntries(healthContractManifest.routes.map((r) => [r.operationId, r]));
  assert.equal(healthContractManifest.routes.length, 3);
  assert.equal(byId.healthFull, undefined);
  assert.deepEqual(byId.healthLive?.security, { type: "none" });
  assert.deepEqual(byId.healthReady?.security, { type: "none" });
  assert.deepEqual(byId.healthStatus?.security, { type: "none" });
});

test("systemContracts: healthFullContract is exported standalone (for the route file/respond() to use) but is not reachable via healthContractManifest", async () => {
  const { healthFullContract, healthContractManifest } = await import("../src/presentation/contracts/system/systemContracts");

  assert.deepEqual(healthFullContract.security, { type: "bearer", roles: ["super_admin"] });
  assert.ok(!healthContractManifest.routes.includes(healthFullContract));
});

test("systemContracts: maintenance mutation routes are super_admin-only, status read is public", async () => {
  const { maintenanceContractManifest } = await import("../src/presentation/contracts/system/systemContracts");

  const byId = Object.fromEntries(maintenanceContractManifest.routes.map((r) => [r.operationId, r]));
  assert.deepEqual(byId.maintenanceStatus?.security, { type: "none" });
  assert.deepEqual(byId.maintenanceStart?.security, { type: "bearer", roles: ["super_admin"] });
  assert.deepEqual(byId.maintenanceStop?.security, { type: "bearer", roles: ["super_admin"] });
});

test("systemContracts: health stays typescript-only; all 3 maintenance routes are now Android-targeted", async () => {
  const { healthContractManifest, maintenanceContractManifest } = await import(
    "../src/presentation/contracts/system/systemContracts"
  );

  for (const route of healthContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
  for (const route of maintenanceContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});

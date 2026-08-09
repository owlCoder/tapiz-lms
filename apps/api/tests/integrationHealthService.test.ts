import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import type Redis from "ioredis";

process.env.JWT_SECRET = "test-secret";

const fakeRedis = {
  get: async () => null,
  setex: async () => "OK" as const,
};

function component(status: "operational" | "degraded" | "unavailable" | "unknown", detailCode = "service_responding") {
  return { status, checkMode: "liveness" as const, detailCode: detailCode as "service_responding" };
}

afterEach(async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  setValkeyClient(null);
});

test("status snapshot reports degraded integrations without turning the API into an outage", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { IntegrationHealthService } = await import("../src/Application/services/system/IntegrationHealthService");
  setValkeyClient(fakeRedis as unknown as Redis);

  const service = new IntegrationHealthService({
    probe: {
      check: async (name) => name === "excel" ? component("unavailable", "service_unreachable") : component("operational"),
    },
    checkDatabase: async () => {},
    checkCache: async () => false,
    now: () => new Date("2026-08-08T10:15:00.000Z"),
  });

  const snapshot = await service.getSnapshot();

  assert.equal(snapshot.overall, "degraded");
  assert.equal(snapshot.checkedAt, "2026-08-08T10:15:00.000Z");
  assert.equal(snapshot.components.cache.detailCode, "db_fallback");
  assert.equal(snapshot.components.excel.status, "unavailable");
  assert.equal(snapshot.components.calendar.detailCode, "local_ics_export");
});

test("database failure is the only status snapshot outage condition", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { IntegrationHealthService } = await import("../src/Application/services/system/IntegrationHealthService");
  setValkeyClient(fakeRedis as unknown as Redis);

  const service = new IntegrationHealthService({
    probe: { check: async () => component("operational") },
    checkDatabase: async () => { throw new Error("database unavailable"); },
    checkCache: async () => true,
  });

  const snapshot = await service.getSnapshot();

  assert.equal(snapshot.overall, "outage");
  assert.equal(snapshot.components.database.status, "unavailable");
  assert.equal(snapshot.components.email.status, "operational");
});

test("status snapshots are single-flight and cached per warm instance", async () => {
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { IntegrationHealthService } = await import("../src/Application/services/system/IntegrationHealthService");
  setValkeyClient(fakeRedis as unknown as Redis);

  let probes = 0;
  const service = new IntegrationHealthService({
    probe: { check: async () => { probes += 1; return component("operational"); } },
    checkDatabase: async () => {},
    checkCache: async () => true,
  });

  await Promise.all([service.getSnapshot(), service.getSnapshot()]);
  await service.getSnapshot();

  assert.equal(probes, 4);
});

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type Redis from "ioredis";

import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { setAppLogger } from "../src/Infrastructure/logging/appLogger";
import type { PlanDefinition } from "../src/Domain/repositories/plan/IPlanDefinitionRepository";
import {
  getPlanDefinitionsCache,
  setPlanDefinitionsCache,
  invalidatePlanDefinitionsCache,
  __resetPlanDefinitionsMemoForTests,
} from "../src/Infrastructure/cache/planCache";

interface FakeRedis {
  get: (key: string) => Promise<string | null>;
  setex: (key: string, ttl: number, value: string) => Promise<"OK">;
  del: (key: string) => Promise<number>;
}

const silentLogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
};

function useRedis(fake: Partial<FakeRedis>): void {
  setValkeyClient(fake as unknown as Redis);
}

const samplePlans: PlanDefinition[] = [
  { id: 1, name: "starter", maxSubjects: 3, features: [] } as unknown as PlanDefinition,
];

beforeEach(() => {
  setAppLogger(silentLogger);
  __resetPlanDefinitionsMemoForTests();
});

afterEach(() => {
  setValkeyClient(null);
  __resetPlanDefinitionsMemoForTests();
});

test("getPlanDefinitionsCache serves from the warm-instance memo without hitting Valkey", async () => {
  let getCalls = 0;
  useRedis({ get: async () => { getCalls++; return null; } });

  await setPlanDefinitionsCache(samplePlans);
  const value = await getPlanDefinitionsCache();

  assert.deepEqual(value, samplePlans);
  assert.equal(getCalls, 0, "memo hit must not call Valkey GET");
});

test("getPlanDefinitionsCache falls back to Valkey once the memo has expired", async () => {
  let getCalls = 0;
  useRedis({ get: async () => { getCalls++; return JSON.stringify(samplePlans); } });

  await setPlanDefinitionsCache(samplePlans);
  __resetPlanDefinitionsMemoForTests(); // simulate TTL expiry without waiting 60s

  const value = await getPlanDefinitionsCache();

  assert.deepEqual(value, samplePlans);
  assert.equal(getCalls, 1, "expired memo must fall back to Valkey GET");
});

test("invalidatePlanDefinitionsCache clears the memo so the next read re-fetches", async () => {
  let getCalls = 0;
  useRedis({
    get: async () => { getCalls++; return null; },
    del: async () => 1,
  });

  await setPlanDefinitionsCache(samplePlans);
  await invalidatePlanDefinitionsCache();
  const value = await getPlanDefinitionsCache();

  assert.equal(value, null);
  assert.equal(getCalls, 1, "invalidate must force the next read past the memo");
});

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type Redis from "ioredis";

import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { setAppLogger } from "../src/Infrastructure/logging/appLogger";
import type { IFacultyRepository } from "../src/Domain/repositories/institution/IFacultyRepository";
import type { Faculty } from "../src/Domain/models/Faculty";

// shared/config (pulled in through cacheKey) requires these at import time.
process.env.JWT_SECRET ??= "test-secret";
process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
const loadCache = () => import("../src/Infrastructure/cache/institutionRowCache");

const silentLogger = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

function memoryRedis() {
  const store = new Map<string, string>();
  return {
    store,
    client: {
      get: async (key: string) => store.get(key) ?? null,
      setex: async (key: string, _ttl: number, value: string) => { store.set(key, value); return "OK"; },
      del: async (...keys: string[]) => { keys.forEach((k) => store.delete(k)); return keys.length; },
    },
  };
}

const faculty: Faculty = {
  id: 4, universityId: 1, name: "Fakultet tehnickih nauka", shortName: "FTN", city: null, contactEmail: null, website: null,
  plan: "pro", licenseActive: true, licenseExpiresAt: new Date("2027-09-30T00:00:00.000Z"), licenseUpdatedAt: null,
  isActive: true, logoUrl: null, createdAt: new Date("2024-01-01T00:00:00.000Z"),
};

beforeEach(() => setAppLogger(silentLogger));
afterEach(() => setValkeyClient(null));

test("a cached faculty comes back with real Date fields, so license expiry checks keep working", async () => {
  const { findFacultyCached } = await loadCache();
  const redis = memoryRedis();
  setValkeyClient(redis.client as unknown as Redis);
  let lookups = 0;
  const repo = { findById: async () => { lookups++; return { ok: true as const, value: faculty }; } } as unknown as IFacultyRepository;

  await findFacultyCached(repo, 4);
  const second = await findFacultyCached(repo, 4);

  assert.equal(lookups, 1);
  assert.ok(second?.licenseExpiresAt instanceof Date);
  assert.equal(second?.licenseExpiresAt?.toISOString(), "2027-09-30T00:00:00.000Z");
});

test("a failed lookup resolves to null and is not cached as 'not found'", async () => {
  const { findFacultyCached } = await loadCache();
  const redis = memoryRedis();
  setValkeyClient(redis.client as unknown as Redis);
  const failing = { findById: async () => ({ ok: false as const, error: { code: "INTERNAL_ERROR" } }) } as unknown as IFacultyRepository;

  assert.equal(await findFacultyCached(failing, 4), null);
  assert.equal(redis.store.size, 0);
});

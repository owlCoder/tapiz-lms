import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import type Redis from "ioredis";

import type { License } from "../src/Domain/models/License";

const silentLogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
};

type FakeRedis = {
  get: (key: string) => Promise<string | null>;
  setex: (key: string, ttl: number, value: string) => Promise<"OK">;
};

async function useRedis(fake: FakeRedis): Promise<void> {
  return loadValkeyClient().then(({ setValkeyClient }) => {
    setValkeyClient(fake as unknown as Redis);
  });
}

function makeLicense(overrides: Partial<License> = {}): License {
  const now = new Date("2026-06-11T10:00:00.000Z");
  return {
    id: overrides.id ?? 1,
    key: overrides.key ?? "ABCD-EFGH-IJKL-MNOP",
    plan: overrides.plan ?? "pro",
    status: overrides.status ?? "unused",
    maxSubjects: overrides.maxSubjects ?? null,
    boundType: overrides.boundType ?? null,
    boundId: overrides.boundId ?? null,
    issuedToEmail: overrides.issuedToEmail ?? "demo@example.com",
    notes: overrides.notes ?? null,
    discountNote: overrides.discountNote ?? null,
    isTrial: overrides.isTrial ?? false,
    trialDays: overrides.trialDays ?? null,
    issuedBy: overrides.issuedBy ?? 7,
    issuedAt: overrides.issuedAt ?? now,
    activatedAt: overrides.activatedAt ?? null,
    expiresAt: overrides.expiresAt ?? null,
    revokedAt: overrides.revokedAt ?? null,
    revokedReason: overrides.revokedReason ?? null,
    supersedesLicenseId: overrides.supersedesLicenseId ?? null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  };
}

beforeEach(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.VALKEY_URL = "redis://127.0.0.1:6379";
});

afterEach(() => {
  return loadValkeyClient().then(({ setValkeyClient }) => {
    setValkeyClient(null);
  });
});

async function loadLicenseService() {
  const [{ LicenseService }, { Ok }] = await Promise.all([
    import("../src/Application/services/license/LicenseService"),
    import("../src/shared/result"),
  ]);
  return { LicenseService, Ok };
}

async function loadValkeyClient() {
  return import("../src/Infrastructure/cache/valkeyClient");
}

async function loadLogger() {
  return import("../src/Infrastructure/logging/appLogger");
}

async function loadLicenseCache() {
  return import("../src/Infrastructure/cache/licenseCache");
}

test("issueLicense preserves behavior and sends email when requested", async () => {
  const [{ LicenseService, Ok }, { setAppLogger }] = await Promise.all([
    loadLicenseService(),
    loadLogger(),
  ]);
  setAppLogger(silentLogger);
  const created = makeLicense({ id: 21, status: "unused", key: "WXYZ-1234-ABCD-5678" });
  const auditCalls: Array<{ action: string; entityId?: number; meta?: string }> = [];
  const sent: Array<{ to: string; key: string }> = [];

  const licenseRepo = {
    list: async () => Ok([]),
    findById: async () => Ok(null),
    findByKey: async () => Ok(null),
    findActiveForBinding: async () => Ok([]),
    create: async () => Ok(created),
    update: async () => Ok(created),
    markExpired: async () => Ok([]),
  };
  const facultyRepo = { findById: async () => Ok({ id: 1 }), update: async () => Ok({ id: 1 }) };
  const universityRepo = { findById: async () => Ok({ id: 1 }), update: async () => Ok({ id: 1 }) };
  const planDefinitionRepo = { findByName: async () => Ok(null) };
  const storageAdminClient = { setQuota: async () => {}, deleteQuota: async () => {} };
  const invoiceRepo = {};
  const mailClient = {
    isEnabled: () => true,
    sendLicenseKey: async (to: string, license: License) => { sent.push({ to, key: license.key }); },
  };
  const auditService = {
    log: async (dto: { action: string; entityId?: number; meta?: string }) => { auditCalls.push(dto); },
    getAll: async () => { throw new Error("unused"); },
    getForFaculty: async () => { throw new Error("unused"); },
  };

  const service = new LicenseService(
    licenseRepo as never,
    facultyRepo as never,
    universityRepo as never,
    planDefinitionRepo as never,
    storageAdminClient as never,
    silentLogger as never,
    invoiceRepo as never,
    mailClient as never,
    auditService as never,
  );

  const result = await service.issueLicense({
    plan: "pro",
    issuedToEmail: "owner@example.com",
    sendEmail: true,
  }, 9);

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.license.id, 21);
  assert.equal(result.value.message, "Licenca je izdata");
  assert.deepEqual(sent, [{ to: "demo@example.com", key: "WXYZ-1234-ABCD-5678" }]);
  assert.deepEqual(auditCalls.map((c) => c.action), ["license_issued", "license_sent"]);
});

test("activateLicense still revokes superseded key and syncs faculty snapshot", async () => {
  const [{ LicenseService, Ok }, { licenseCacheKey }, { setAppLogger }, { makeLicenseKey }] = await Promise.all([
    loadLicenseService(),
    loadLicenseCache(),
    loadLogger(),
    import("../src/Domain/utils/licenseKey"),
  ]);
  setAppLogger(silentLogger);
  const activationKey = makeLicenseKey();
  const previous = makeLicense({
    id: 2,
    status: "active",
    boundType: "faculty",
    boundId: 55,
    expiresAt: new Date("2026-06-20T00:00:00.000Z"),
  });
  const pending = makeLicense({
    id: 3,
    status: "unused",
    key: activationKey,
    supersedesLicenseId: 2,
    isTrial: true,
    trialDays: 5,
  });
  let activeForBinding: License[] = [];
  const updatedIds: number[] = [];
  const facultyUpdates: Array<{ id: number; plan: string; licenseId: number | null }> = [];
  const cache = new Map<string, string>();

  await useRedis({
    get: async (key) => cache.get(key) ?? null,
    setex: async (key, _ttl, value) => { cache.set(key, value); return "OK"; },
  });

  const licenseRepo = {
    list: async () => Ok([]),
    findById: async (id: number) => Ok(id === 2 ? previous : pending),
    findByKey: async (key: string) => Ok(key === activationKey ? pending : null),
    findActiveForBinding: async () => Ok(activeForBinding),
    create: async () => Ok(pending),
    update: async (id: number, data: Partial<License>) => {
      updatedIds.push(id);
      if (id === 2) {
        Object.assign(previous, data);
        return Ok(previous);
      }
      Object.assign(pending, data);
      activeForBinding = [pending];
      return Ok(pending);
    },
    updateIfStatus: async (id: number, expectedStatus: string, data: Partial<License>) => {
      const current = id === 2 ? previous : pending;
      if (current.status !== expectedStatus) return Ok(null);
      updatedIds.push(id);
      Object.assign(current, data);
      if (id !== 2) activeForBinding = [pending];
      return Ok(current);
    },
    markExpired: async () => Ok([]),
  };
  const facultyRepo = {
    findById: async () => Ok({ id: 55 }),
    update: async (id: number, data: { plan: string; licenseId: number | null }) => {
      facultyUpdates.push({ id, plan: data.plan, licenseId: data.licenseId });
      return Ok({ id, ...data });
    },
  };
  const universityRepo = { findById: async () => Ok({ id: 1 }), update: async () => Ok({ id: 1 }) };
  const planDefinitionRepo = { findByName: async () => Ok(null) };
  const storageAdminClient = { setQuota: async () => {}, deleteQuota: async () => {} };
  const invoiceRepo = {};
  const auditService = {
    log: async () => {},
    getAll: async () => { throw new Error("unused"); },
    getForFaculty: async () => { throw new Error("unused"); },
  };

  const service = new LicenseService(
    licenseRepo as never,
    facultyRepo as never,
    universityRepo as never,
    planDefinitionRepo as never,
    storageAdminClient as never,
    silentLogger as never,
    invoiceRepo as never,
    undefined,
    auditService as never,
  );

  const result = await service.activateLicense({
    key: activationKey.toLowerCase(),
    boundType: "faculty",
    boundId: 55,
  }, 77);

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(updatedIds, [2, 3]);
  assert.equal(previous.status, "revoked");
  assert.equal(result.value.license.status, "active");
  assert.equal(result.value.license.boundId, 55);
  assert.deepEqual(facultyUpdates, [{ id: 55, plan: "pro", licenseId: 3 }]);
  assert.ok(cache.has(licenseCacheKey("faculty", 55)));
});

test("getOrSyncCurrentForBinding still returns cached snapshot without hitting repositories again", async () => {
  const [{ LicenseService, Ok }, { licenseCacheKey }, { setAppLogger }] = await Promise.all([
    loadLicenseService(),
    loadLicenseCache(),
    loadLogger(),
  ]);
  setAppLogger(silentLogger);
  const cache = new Map<string, string>();
  const key = licenseCacheKey("faculty", 10);
  cache.set(key, JSON.stringify({
    plan: "enterprise",
    licenseId: 44,
    licenseActive: true,
    licenseExpiresAt: null,
    status: "active",
    isTrial: false,
    graceUntil: null,
  }));

  await useRedis({
    get: async (cacheKey) => cache.get(cacheKey) ?? null,
    setex: async (cacheKey, _ttl, value) => { cache.set(cacheKey, value); return "OK"; },
  });

  let facultyFindCalls = 0;
  const licenseRepo = {
    list: async () => Ok([]),
    findById: async () => Ok(null),
    findByKey: async () => Ok(null),
    findActiveForBinding: async () => Ok([]),
    create: async () => Ok(makeLicense()),
    update: async () => Ok(makeLicense()),
    markExpired: async () => Ok([]),
  };
  const facultyRepo = {
    findById: async () => { facultyFindCalls++; return Ok({ id: 10 }); },
    update: async () => Ok({ id: 10 }),
  };
  const universityRepo = { findById: async () => Ok({ id: 1 }), update: async () => Ok({ id: 1 }) };

  const service = new LicenseService(
    licenseRepo as never,
    facultyRepo as never,
    universityRepo as never,
  );

  const result = await service.getOrSyncCurrentForBinding("faculty", 10);

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.plan, "enterprise");
  assert.equal(result.value.licenseId, 44);
  assert.equal(facultyFindCalls, 0, "binding lookup should not run on cache hit");
});

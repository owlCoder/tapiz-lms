import assert from "node:assert/strict";
import { test } from "node:test";
import type { Redis } from "ioredis";

process.env.JWT_SECRET = "access-test-secret";

/**
 * The audit scenario: a marker publish fails, Valkey recovers, and a second instance must not read
 * "no marker" as "not revoked". These tests drive the real Valkey-backed store through a minimal
 * in-memory client, so the trust protocol itself (generation, fence, rebuild) is what is pinned.
 */

type Entry = { value: string };

function fakeValkey() {
  const data = new Map<string, Entry>();
  let failSets = false;
  const set = async (key: string, value: string, ...args: unknown[]) => {
    if (failSets && key.includes("revoked-family")) throw new Error("connection reset");
    if (args.includes("NX") && data.has(key)) return null;
    data.set(key, { value });
    return "OK";
  };
  const client = {
    status: "ready",
    async mget(...keys: string[]) { return keys.map((key) => data.get(key)?.value ?? null); },
    async get(key: string) { return data.get(key)?.value ?? null; },
    set,
    async incr(key: string) { const next = Number(data.get(key)?.value ?? "0") + 1; data.set(key, { value: String(next) }); return next; },
    async del(key: string) { return data.delete(key) ? 1 : 0; },
    pipeline() {
      const ops: Array<() => Promise<unknown>> = [];
      const p = {
        set(...a: [string, string, ...unknown[]]) { ops.push(() => set(...a)); return p; },
        del(key: string) { ops.push(() => client.del(key)); return p; },
        async exec() {
          const out: Array<[Error | null, unknown]> = [];
          for (const op of ops) { try { out.push([null, await op()]); } catch (e) { out.push([e as Error, null]); } }
          return out;
        },
      };
      return p;
    },
  };
  return { client, data, setFailing: (v: boolean) => { failSets = v; } };
}

async function setup() {
  const fake = fakeValkey();
  const [{ setValkeyClient }, { valkeySessionRevocationStore }, access, { SessionRevocationReconciler }] = await Promise.all([
    import("../src/Infrastructure/cache/valkeyClient"),
    import("../src/Infrastructure/cache/sessionRevocationCache"),
    import("../src/Application/services/auth/token/sessionFamilyAccess"),
    import("../src/Application/services/auth/token/SessionRevocationReconciler"),
  ]);
  setValkeyClient(fake.client as unknown as Redis);
  const dbRevoked = new Set<string>();
  let dbLookups = 0;
  const repo = {
    async listFamiliesRevokedSince() {
      return [...dbRevoked].map((familyId) => ({ userId: 1, role: "student" as const, familyId, revokedAt: new Date() }));
    },
  };
  const reconciler = new SessionRevocationReconciler(repo, valkeySessionRevocationStore);
  access.configureSessionFamilyAccess(
    async (_u, _r, familyId) => { dbLookups++; return dbRevoked.has(familyId); },
    valkeySessionRevocationStore,
    () => reconciler.reconcile(),
  );
  return { fake, store: valkeySessionRevocationStore, reconciler, dbRevoked, access, lookups: () => dbLookups };
}

test("an untrusted store falls back to the DB instead of accepting a revoked session", async () => {
  const { fake, store, reconciler, dbRevoked, access, lookups } = await setup();
  await reconciler.reconcile();

  // Revocation committed to the DB, but every marker write fails.
  dbRevoked.add("family-a");
  fake.setFailing(true);
  await store.markRevoked(1, "student", "family-a");
  fake.setFailing(false);

  // Another instance (no in-process memory of the revocation) must not trust "no marker".
  await assert.rejects(store.isRevoked(1, "student", "family-a"), { name: "RevocationStoreUntrustedError" });

  // The auth check answers from the DB and requests a rebuild in the background.
  assert.equal(await access.isSessionFamilyAccessRevoked(1, "student", "family-a"), true);
  assert.equal(lookups(), 1);
  await new Promise((resolve) => setTimeout(resolve, 20));

  // The rebuild republished the marker from the DB; the store answers on its own again.
  assert.equal(await store.isRevoked(1, "student", "family-a"), true);
  assert.equal(await store.isRevoked(1, "student", "family-b"), false);
  assert.equal(await access.isSessionFamilyAccessRevoked(1, "student", "family-b"), false);
  assert.equal(lookups(), 1);
  assert.equal((await reconciler.reconcile()).families, 1);
});

test("a fresh Valkey is untrusted until the first rebuild", async () => {
  const { store } = await setup();
  await assert.rejects(store.isRevoked(1, "student", "family-x"), { name: "RevocationStoreUntrustedError" });
});

test("a publish failure during a rebuild leaves the store untrusted", async () => {
  const { fake, store, dbRevoked } = await setup();
  const fence = await store.beginRestore();
  assert.notEqual(fence, null);
  // Revoked after the rebuild read the DB, and its marker failed: the rebuild must not trust it away.
  dbRevoked.add("family-late");
  fake.setFailing(true);
  await store.markRevoked(1, "student", "family-late");
  fake.setFailing(false);
  await store.restore([], fence!);
  await assert.rejects(store.isRevoked(1, "student", "family-late"), { name: "RevocationStoreUntrustedError" });
});

test("only one rebuild runs at a time across instances", async () => {
  const { store } = await setup();
  assert.notEqual(await store.beginRestore(), null);
  assert.equal(await store.beginRestore(), null);
});

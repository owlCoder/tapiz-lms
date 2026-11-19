import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import Redis from "ioredis";
import { cacheWithFallback } from "../src/Infrastructure/cache/cacheWithFallback";
import { cacheFillKey } from "../src/Infrastructure/cache/sharedCacheLoad";
import { invalidate, invalidateMany, invalidatePattern } from "../src/Infrastructure/cache/cacheHelper";
import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { setAppLogger } from "../src/Infrastructure/logging/appLogger";

process.env.JWT_SECRET ??= "cache-test-secret";
process.env.JWT_REFRESH_SECRET ??= "cache-test-refresh";
const binary = process.platform === "win32" ? undefined
  : ["valkey-server", "redis-server"].find(name => spawnSync(name, ["--version"], { stdio: "ignore" }).status === 0);
let server: ChildProcess;
let client: Redis;
let directory: string;
const silent = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

before(async () => {
  if (!binary) return;
  // Private Unix socket, no TCP listener, no persistence, no external cache credentials.
  directory = await mkdtemp("/tmp/tapiz-cache-test-");
  const socket = `${directory}/redis.sock`;
  server = spawn(binary, ["--port", "0", "--unixsocket", socket, "--unixsocketperm", "700", "--save", "", "--appendonly", "no"], { stdio: "ignore" });
  for (let attempt = 0; attempt < 100; attempt++) {
    client = new Redis({ path: socket, lazyConnect: true, retryStrategy: () => null, maxRetriesPerRequest: 0 });
    client.on("error", () => {});
    try { await client.connect(); return; } catch { client.disconnect(); await delay(20); }
  }
  throw new Error("Private Valkey did not start");
});
beforeEach(async () => {
  if (!binary) return;
  await client.flushdb();
  setValkeyClient(client);
  setAppLogger(silent);
});
after(async () => {
  setValkeyClient(null);
  client?.disconnect();
  if (server && server.exitCode === null) {
    const exited = new Promise(resolve => server.once("exit", resolve));
    server.kill("SIGTERM"); await exited;
  }
  if (directory) await rm(directory, { recursive: true, force: true });
});
const options = { skip: binary ? false : "Install valkey-server or redis-server for isolated cache integration checks", timeout: 5000 };
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
async function waitFor(predicate: () => boolean) {
  for (let i = 0; i < 100; i++) { if (predicate()) return; await delay(5); }
  assert.fail("Expected cache work to start");
}

test("40 simultaneous reads share one source load and retain the original TTL", options, async () => {
  const source = deferred<{ revision: number }>(); let reads = 0;
  const read = () => cacheWithFallback({ key: "subjects:all", ttlSeconds: 60, coalesce: true,
    fetch: () => { reads++; return source.promise; } });
  const results = Array.from({ length: 40 }, read);
  await waitFor(() => reads > 0); await delay(20);
  assert.equal(reads, 1);
  source.resolve({ revision: 1 });
  assert.deepEqual(await Promise.all(results), Array.from({ length: 40 }, () => ({ revision: 1 })));
  assert.ok(await client.ttl("subjects:all") <= 60);
  assert.ok(await client.ttl("subjects:all") > 55);
  await read(); assert.equal(reads, 1);
});

test("different users never share a pending result", options, async () => {
  const source = deferred<void>(); const reads = new Map<number, number>();
  const requests = Array.from({ length: 20 }, (_, i) => {
    const id = i % 2 + 1;
    return cacheWithFallback({ key: `subjects:student:${id}`, ttlSeconds: 60, coalesce: true,
      fetch: async () => { reads.set(id, (reads.get(id) ?? 0) + 1); await source.promise; return { userId: id }; },
    });
  });
  await waitFor(() => reads.size === 2); await delay(20); source.resolve();
  const values = await Promise.all(requests);
  values.forEach((value, i) => assert.equal(value.userId, i % 2 + 1));
  assert.deepEqual([...reads.values()], [1, 1]);
});

for (const mode of ["single", "many", "pattern", "other-instance", "expired-lease"] as const) {
  test(`${mode}: old fills cannot overwrite fresh data or capture post-invalidation readers`, options, async () => {
    const key = "subjects:student:7";
    const old = deferred<{ revision: number }>(); let started = false;
    const first = cacheWithFallback({ key, ttlSeconds: 60, coalesce: true,
      fetch: () => { started = true; return old.promise; } });
    await waitFor(() => started);
    if (mode === "single") await invalidate(key);
    if (mode === "many") await invalidateMany([key]);
    if (mode === "pattern") await invalidatePattern("subjects:*");
    if (mode === "other-instance") {
      const other = client.duplicate(); await other.del(key, cacheFillKey(key)); other.disconnect();
    }
    if (mode === "expired-lease") { await client.pexpire(cacheFillKey(key), 1); await delay(10); }
    const fresh = await cacheWithFallback({ key, ttlSeconds: 60, coalesce: true, fetch: async () => ({ revision: 2 }) });
    assert.deepEqual(fresh, { revision: 2 });
    old.resolve({ revision: 1 });
    assert.deepEqual(await first, { revision: 1 }); // This read began before the mutation.
    assert.deepEqual(JSON.parse((await client.get(key))!), { revision: 2 });
    assert.equal(await client.get(cacheFillKey(key)), null);
  });
}

test("source failures propagate to every waiter and release the lease for retry", options, async () => {
  const source = deferred<number>(); let reads = 0;
  const results = Promise.allSettled(Array.from({ length: 10 }, () => cacheWithFallback({
    key: "subjects:all", ttlSeconds: 60, coalesce: true, fetch: () => { reads++; return source.promise; },
  })));
  await waitFor(() => reads > 0); await delay(20); source.reject(new Error("DB failed"));
  assert.ok((await results).every(result => result.status === "rejected"));
  assert.equal(reads, 1);
  assert.equal(await client.get(cacheFillKey("subjects:all")), null);
  assert.equal(await cacheWithFallback({ key: "subjects:all", ttlSeconds: 60, coalesce: true, fetch: async () => 42 }), 42);
});

test("cache read/write failures return the source value", options, async () => {
  setValkeyClient({ mget: async () => { throw new Error("cache offline"); } } as never);
  assert.equal(await cacheWithFallback({ key: "k", ttlSeconds: 60, coalesce: true, fetch: async () => 42 }), 42);
  setValkeyClient({ mget: client.mget.bind(client), set: client.set.bind(client), eval: async () => { throw new Error("write failed"); } } as never);
  assert.equal(await cacheWithFallback({ key: "k", ttlSeconds: 60, coalesce: true, fetch: async () => 43 }), 43);
});

test("subject updates clear owners, collaborators and enrolled students, retaining unrelated lists", options, async () => {
  const { SubjectBaseService } = await import("../src/Application/services/subject/SubjectBaseService");
  const { cacheKey } = await import("../src/shared/cacheKey");
  const subject = { id: 7, name: "Before", code: "CS", academicYear: "2026/2027", smer: "PR", assistant: { id: 1 } };
  let queries = 0;
  const service = new SubjectBaseService({
    findById: async () => ({ ok: true, value: subject }), update: async () => ({ ok: true, value: subject }),
    findRelatedUserIds: async (ids: number[]) => { queries++; assert.deepEqual(ids, [7]); return { ok: true, value: { assistantIds: [1, 2], studentIds: [10] } }; },
  } as never, {} as never, { hasAccess: async () => ({ ok: true, value: true }) } as never, {} as never);
  const changed = [cacheKey("subjects", "all"), cacheKey("subjects", "assistant", 1), cacheKey("subjects", "assistant", 2), cacheKey("subjects", "student", 10)];
  const retained = [cacheKey("subjects", "assistant", 9), cacheKey("subjects", "student", 99)];
  for (const key of [...changed, ...retained]) { await client.setex(key, 60, "cached"); await client.setex(cacheFillKey(key), 30, "pending"); }
  assert.equal((await service.update(1, 7, { name: "After" })).ok, true);
  assert.equal(queries, 1);
  for (const key of changed) { assert.equal(await client.get(key), null); assert.equal(await client.get(cacheFillKey(key)), null); }
  for (const key of retained) assert.equal(await client.get(key), "cached");
});

test("membership lookup failure retains broad invalidation as a correctness fallback", options, async () => {
  const { SubjectBaseService } = await import("../src/Application/services/subject/SubjectBaseService");
  const { cacheKey } = await import("../src/shared/cacheKey");
  const subject = { id: 7, assistant: { id: 1 }, isActive: true };
  const service = new SubjectBaseService({ findById: async () => ({ ok: true, value: subject }),
    update: async () => ({ ok: true, value: subject }), findRelatedUserIds: async () => { throw new Error("DB unavailable"); },
  } as never, {} as never, {} as never, {} as never);
  const key = cacheKey("subjects", "student", 99); await client.setex(key, 60, "cached");
  assert.equal((await service.deactivate(1, 7)).ok, true);
  assert.equal(await client.get(key), null);
});

test("collaborator membership changes invalidate only that assistant's list and fill lease", options, async () => {
  const { SubjectAssistantService } = await import("../src/Application/services/subject/SubjectAssistantService");
  const { cacheKey } = await import("../src/shared/cacheKey");
  const service = new SubjectAssistantService({ assign: async () => ({ ok: true, value: undefined }),
    unassign: async () => ({ ok: true, value: undefined }),
  } as never, { findById: async () => ({ ok: true, value: { id: 7, assistant: { id: 1 } } }) } as never,
  {} as never, {} as never, {} as never);
  const target = cacheKey("subjects", "assistant", 2), other = cacheKey("subjects", "assistant", 3);
  for (const action of [() => service.addAssistant(1, 7, 2), () => service.removeAssistant(1, 7, 2)]) {
    await client.setex(target, 60, "cached"); await client.setex(cacheFillKey(target), 30, "pending");
    await client.setex(other, 60, "unrelated");
    assert.equal((await action()).ok, true);
    assert.equal(await client.get(target), null); assert.equal(await client.get(cacheFillKey(target)), null);
    assert.equal(await client.get(other), "unrelated");
  }
});

test("reordering several subjects resolves the affected users in one query", options, async () => {
  const { SubjectBaseService } = await import("../src/Application/services/subject/SubjectBaseService");
  let reads = 0;
  const service = new SubjectBaseService({ findAllByAssistant: async () => ({ ok: true, value: [{ id: 7 }, { id: 8 }] }),
    reorder: async () => ({ ok: true, value: undefined }),
    findRelatedUserIds: async (ids: number[]) => { reads++; assert.deepEqual(ids, [8, 7]); return { ok: true, value: { assistantIds: [1, 2], studentIds: [10] } }; },
  } as never, {} as never, {} as never, {} as never);
  assert.equal((await service.reorder(1, [8, 7])).ok, true);
  assert.equal(reads, 1);
});

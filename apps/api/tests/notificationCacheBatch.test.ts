import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { setAppLogger } from "../src/Infrastructure/logging/appLogger";

process.env.JWT_SECRET ??= "batch-test-secret";
process.env.JWT_REFRESH_SECRET ??= "batch-test-refresh";
afterEach(() => setValkeyClient(null));

async function fixture(deadline: number | null, count: number | null, dbDeadline: Date | null = null) {
  const { NotificationBaseService } = await import("../src/Application/services/notification/NotificationBaseService");
  const store = new Map<string, string>();
  if (deadline !== null) store.set("notif:snooze:7", JSON.stringify(deadline));
  if (count !== null) store.set("notif:unread:7", JSON.stringify(count));
  const calls = { mget: 0, get: 0, snooze: 0, count: 0, deletes: 0, writes: [] as Array<[string, number]> };
  let currentDeadline = dbDeadline;
  const redis = {
    mget: async (...keys: string[]) => { calls.mget++; return keys.map(key => store.get(key) ?? null); },
    get: async (key: string) => { calls.get++; return store.get(key) ?? null; },
    setex: async (key: string, ttl: number, value: string) => { calls.writes.push([key, ttl]); store.set(key, value); return "OK"; },
    del: async (...keys: string[]) => { calls.deletes++; keys.forEach(key => store.delete(key)); return keys.length; },
  };
  setValkeyClient(redis as never);
  setAppLogger({ info: () => {}, warn: () => {}, error: () => {}, debug: () => {} });
  const service = new NotificationBaseService({
    getUnreadCount: async () => { calls.count++; return { ok: true, value: 9 }; },
    getSnoozedUntil: async () => { calls.snooze++; return { ok: true, value: currentDeadline }; },
    setSnoozedUntil: async (_id: number, until: Date | null) => { currentDeadline = until; return { ok: true, value: undefined }; },
  } as never, {} as never, {} as never, {} as never);
  return { service, calls, redis, store };
}

test("warm unread badge reads both keys in one round-trip without GET or DB queries", async () => {
  const { service, calls } = await fixture(0, 7);
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 7 });
  assert.equal(calls.mget, 1); assert.equal(calls.get, 0);
  assert.equal(calls.snooze + calls.count, 0);
});

test("active and expired cached snoozes retain their deadline semantics", async () => {
  const active = await fixture(Date.now() + 60_000, null);
  assert.deepEqual(await active.service.getUnreadCount(7), { ok: true, value: 0 });
  assert.equal(active.calls.snooze + active.calls.count + active.calls.get, 0);
  const expired = await fixture(Date.now() - 1, 7);
  assert.deepEqual(await expired.service.getUnreadCount(7), { ok: true, value: 7 });
});

test("a partial miss reads only the missing value and keeps its 120-second TTL", async () => {
  const { service, calls } = await fixture(0, null);
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 9 });
  assert.equal(calls.count, 1); assert.equal(calls.snooze, 0); assert.equal(calls.get, 0);
  assert.deepEqual(calls.writes, [["notif:unread:7", 120]]);
});

test("a missing snooze is checked before returning a cached unread count", async () => {
  const { service, calls } = await fixture(null, 7, new Date(Date.now() + 60_000));
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 0 });
  assert.equal(calls.snooze, 1); assert.equal(calls.count + calls.get, 0);
  assert.deepEqual(calls.writes, [["notif:snooze:7", 120]]);
});

test("corrupt count cache falls back to the database without another GET", async () => {
  const { service, calls, store } = await fixture(0, null);
  store.set("notif:unread:7", "bad-json{");
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 9 });
  assert.equal(calls.count, 1); assert.equal(calls.get, 0);
});

test("cache outage preserves DB fallback and does not retry the failed read", async () => {
  const { service, calls, redis } = await fixture(null, null);
  redis.mget = async () => { calls.mget++; throw new Error("offline"); };
  redis.setex = async () => { throw new Error("offline"); };
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 9 });
  assert.equal(calls.mget, 1); assert.equal(calls.get, 0);
  assert.equal(calls.snooze, 1); assert.equal(calls.count, 1);
});

test("changing snooze invalidates both values atomically and takes effect immediately", async () => {
  const { service, calls, store } = await fixture(0, 7);
  await service.setSnooze(7, new Date(Date.now() + 60_000));
  assert.equal(calls.deletes, 1);
  assert.equal(store.has("notif:unread:7"), false);
  assert.equal(store.has("notif:snooze:7"), false);
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 0 });
  await service.setSnooze(7, null);
  assert.deepEqual(await service.getUnreadCount(7), { ok: true, value: 9 });
});

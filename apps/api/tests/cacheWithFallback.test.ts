import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type Redis from "ioredis";

import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { setAppLogger } from "../src/Infrastructure/logging/appLogger";
import { cacheWithFallback } from "../src/Infrastructure/cache/cacheWithFallback";

// Minimal scripted fake of the subset of ioredis used by the helper.
interface FakeRedis {
  get: (key: string) => Promise<string | null>;
  setex: (key: string, ttl: number, value: string) => Promise<"OK">;
}

const silentLogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
};

function useRedis(fake: FakeRedis): void {
  setValkeyClient(fake as unknown as Redis);
}

beforeEach(() => {
  // Silent logger so warn-level cache failures do not pollute test output.
  setAppLogger(silentLogger);
});

afterEach(() => {
  // Reset so a later real lookup would re-create the client lazily.
  setValkeyClient(null);
});

test("returns parsed cached value on hit and does NOT call fetch", async () => {
  const setexCalls: unknown[] = [];
  useRedis({
    get: async () => JSON.stringify({ id: 1, name: "cached" }),
    setex: async (...args) => { setexCalls.push(args); return "OK"; },
  });

  let fetchCalls = 0;
  const value = await cacheWithFallback<{ id: number; name: string }>({
    key: "k",
    ttlSeconds: 60,
    fetch: async () => { fetchCalls++; return { id: 1, name: "fresh" }; },
  });

  assert.deepEqual(value, { id: 1, name: "cached" });
  assert.equal(fetchCalls, 0, "fetch must not run on a cache hit");
  assert.equal(setexCalls.length, 0, "no write-back on a cache hit");
});

test("on miss calls fetch and writes back with the exact key + TTL", async () => {
  const setexCalls: Array<[string, number, string]> = [];
  useRedis({
    get: async () => null,
    setex: async (key, ttl, value) => { setexCalls.push([key, ttl, value]); return "OK"; },
  });

  let fetchCalls = 0;
  const value = await cacheWithFallback<{ id: number }>({
    key: "quiz:1:detail",
    ttlSeconds: 60,
    fetch: async () => { fetchCalls++; return { id: 1 }; },
  });

  assert.deepEqual(value, { id: 1 });
  assert.equal(fetchCalls, 1, "fetch runs exactly once on a miss");
  assert.equal(setexCalls.length, 1, "writes back exactly once");
  assert.deepEqual(setexCalls[0], ["quiz:1:detail", 60, JSON.stringify({ id: 1 })]);
});

test("cache GET down: falls back to fetch and never throws", async () => {
  useRedis({
    get: async () => { throw new Error("ECONNREFUSED"); },
    setex: async () => { throw new Error("ECONNREFUSED"); },
  });

  let fetchCalls = 0;
  const value = await cacheWithFallback<number>({
    key: "k",
    ttlSeconds: 30,
    fetch: async () => { fetchCalls++; return 42; },
  });

  assert.equal(value, 42);
  assert.equal(fetchCalls, 1, "fetch covers the cache outage");
});

test("write-back failure does not throw and still returns fetched value", async () => {
  useRedis({
    get: async () => null,
    setex: async () => { throw new Error("write failed"); },
  });

  const value = await cacheWithFallback<string>({
    key: "k",
    ttlSeconds: 10,
    serialize: (v) => v,
    deserialize: (raw) => raw,
    fetch: async () => "computed",
  });

  assert.equal(value, "computed");
});

test("corrupt cached entry is treated as a miss (deserialize throws -> fetch)", async () => {
  const setexCalls: Array<[string, number, string]> = [];
  useRedis({
    get: async () => "not-json{",
    setex: async (key, ttl, value) => { setexCalls.push([key, ttl, value]); return "OK"; },
  });

  let fetchCalls = 0;
  const value = await cacheWithFallback<{ ok: boolean }>({
    key: "k",
    ttlSeconds: 5,
    fetch: async () => { fetchCalls++; return { ok: true }; },
  });

  assert.deepEqual(value, { ok: true });
  assert.equal(fetchCalls, 1, "bad JSON falls through to fetch");
  assert.equal(setexCalls.length, 1, "and rewrites a valid entry");
});

test("identity serializers store the value verbatim (no JSON quoting)", async () => {
  const setexCalls: Array<[string, number, string]> = [];
  useRedis({
    get: async () => null,
    setex: async (key, ttl, value) => { setexCalls.push([key, ttl, value]); return "OK"; },
  });

  await cacheWithFallback<string>({
    key: "session:qr:9",
    ttlSeconds: 120,
    serialize: (v) => v,
    deserialize: (raw) => raw,
    fetch: async () => "data:image/png;base64,AAAA",
  });

  assert.deepEqual(setexCalls[0], ["session:qr:9", 120, "data:image/png;base64,AAAA"]);
});

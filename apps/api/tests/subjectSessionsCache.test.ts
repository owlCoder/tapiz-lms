import assert from "node:assert/strict";
import { test } from "node:test";
import type { Redis } from "ioredis";

process.env.JWT_SECRET = "test-secret";

test("concurrent cold reads of one subject's session list run a single DB load", async () => {
  const [{ setValkeyClient }, { getSubjectSessionsCached }] = await Promise.all([
    import("../src/Infrastructure/cache/valkeyClient"),
    import("../src/Infrastructure/cache/subjectSessionsCache"),
  ]);
  const store = new Map<string, string>();
  setValkeyClient({
    status: "ready",
    async get(key: string) { return store.get(key) ?? null; },
    async setex(key: string, _ttl: number, value: string) { store.set(key, value); return "OK"; },
  } as unknown as Redis);

  let loads = 0;
  const load = async () => {
    loads++;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return [];
  };
  await Promise.all(Array.from({ length: 100 }, () => getSubjectSessionsCached(42, load)));
  assert.equal(loads, 1);
  setValkeyClient(null);
});

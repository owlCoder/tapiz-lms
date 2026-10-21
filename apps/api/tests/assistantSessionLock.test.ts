import { test } from "node:test";
import assert from "node:assert/strict";

// `AssistantAccountService` pulls in `shared/config`, which requires this at import time.
process.env.JWT_SECRET = "test-secret";

/** The inactivity lock is the assistant's own choice, bounded to 5 min .. 8 h by the service. */
async function makeService(stored: number | null) {
  const writes: number[] = [];
  const repo = {
    getIdleLockMinutes: async () => ({ ok: true as const, value: stored }),
    updateIdleLockMinutes: async (_id: number, minutes: number) => {
      writes.push(minutes);
      return { ok: true as const, value: undefined };
    },
  };
  const { AssistantAccountService } = await import("../src/Application/services/auth/account/AssistantAccountService");
  return { service: new AssistantAccountService(repo as never, {} as never), writes };
}

test("returns the stored minutes with the bounds the client must respect", async () => {
  const { service } = await makeService(30);
  const result = await service.getSessionLock(1);
  assert.deepEqual(result, { ok: true, value: { idleLockMinutes: 30, minMinutes: 5, maxMinutes: 480 } });
});

test("an unknown assistant is not found rather than a default", async () => {
  const { service } = await makeService(null);
  const result = await service.getSessionLock(1);
  assert.equal(result.ok, false);
});

test("accepts both bounds and rejects anything outside 5 min .. 8 h", async () => {
  const { service, writes } = await makeService(30);
  for (const minutes of [5, 480]) assert.equal((await service.updateSessionLock(1, minutes)).ok, true);
  for (const minutes of [4, 481, 720, 30.5]) assert.equal((await service.updateSessionLock(1, minutes)).ok, false);
  assert.deepEqual(writes, [5, 480]);
});

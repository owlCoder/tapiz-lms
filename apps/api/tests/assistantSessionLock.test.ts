import { test } from "node:test";
import assert from "node:assert/strict";

// `AssistantAccountService` pulls in `shared/config`, which requires this at import time.
process.env.JWT_SECRET = "test-secret";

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
  const { service } = await makeService(0);
  const result = await service.getSessionLock(1);
  assert.deepEqual(result, { ok: true, value: { idleLockMinutes: 0, minMinutes: 5, maxMinutes: 480 } });
});

test("an unknown assistant is not found rather than a default", async () => {
  const { service } = await makeService(null);
  const result = await service.getSessionLock(1);
  assert.equal(result.ok, false);
});

test("accepts off and both timeout bounds, and rejects invalid values", async () => {
  const { service, writes } = await makeService(30);
  const { updateAssistantSessionLockSchema } = await import("../src/presentation/schemas/auth/authSchemas");
  for (const minutes of [0, 5, 480]) {
    assert.equal(updateAssistantSessionLockSchema.safeParse({ idleLockMinutes: minutes }).success, true);
    assert.equal((await service.updateSessionLock(1, minutes)).ok, true);
  }
  for (const minutes of [-1, 1, 4, 481, 720, 30.5]) {
    assert.equal(updateAssistantSessionLockSchema.safeParse({ idleLockMinutes: minutes }).success, false);
    assert.equal((await service.updateSessionLock(1, minutes)).ok, false);
  }
  assert.deepEqual(writes, [0, 5, 480]);
});

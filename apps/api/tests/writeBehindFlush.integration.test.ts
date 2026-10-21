import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Redis from "ioredis";

const valkeyUrl = process.env.TAPIZ_TEST_VALKEY_URL;

test("write-behind flush commits a burst in few batches and never strands a late write", {
  skip: !valkeyUrl,
  timeout: 30_000,
}, async () => {
  assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(valkeyUrl!).hostname), "disposable local Valkey only");
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { drainBackgroundTasks } = await import("../src/Infrastructure/background/backgroundTask");
  const { scheduleWriteBehindFlush } = await import("../src/Infrastructure/cache/writeBehindFlush");
  const valkey = new Redis(valkeyUrl!);
  setValkeyClient(valkey);
  const claimKey = `write-behind-test:${randomUUID()}`;

  let buffered = 0;
  let committed = 0;
  let flushes = 0;
  const write = () => {
    buffered++;
    scheduleWriteBehindFlush({
      label: "write-behind-test",
      claimKey,
      delayMs: 100,
      flush: async () => {
        flushes++;
        const batch = buffered;
        await new Promise((resolve) => setTimeout(resolve, 50));
        // A write that lands during this flush is not in its batch; only the re-check can catch it.
        committed += batch;
        buffered -= batch;
      },
      pending: async () => buffered,
    });
  };

  try {
    for (let i = 0; i < 40; i++) write();
    setTimeout(write, 120); // arrives while the first flush is running
    await new Promise((resolve) => setTimeout(resolve, 200));
    await drainBackgroundTasks(10_000);
    assert.equal(committed, 41);
    assert.equal(buffered, 0);
    assert.ok(flushes <= 3, `a burst should be a few batches, got ${flushes}`);
    assert.equal(await valkey.exists(claimKey), 0, "the claim is released");
  } finally {
    await valkey.del(claimKey);
    valkey.disconnect();
  }
});

import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createSendThrottle, getSendDelayMs, type SleepFn } from "./sendThrottle.js";

/**
 * Records every sleep it is asked to perform without spending any wall time, so the pacing can be
 * asserted exactly. Nothing in this file waits on a real timer.
 */
function recordingSleep(): { sleep: SleepFn; calls: number[] } {
  const calls: number[] = [];
  const sleep: SleepFn = async (ms) => {
    calls.push(ms);
  };
  return { sleep, calls };
}

/** Drives the throttle the way a batch route does: call it once at the top of each iteration. */
async function runBatch(recipientCount: number, delayMs: number, sleep: SleepFn): Promise<void> {
  const throttle = createSendThrottle(delayMs, sleep);
  for (let i = 0; i < recipientCount; i++) {
    await throttle();
  }
}

describe("getSendDelayMs", () => {
  const original = process.env.MAIL_SEND_DELAY_MS;

  beforeEach(() => {
    delete process.env.MAIL_SEND_DELAY_MS;
  });

  afterEach(() => {
    if (original === undefined) delete process.env.MAIL_SEND_DELAY_MS;
    else process.env.MAIL_SEND_DELAY_MS = original;
  });

  test("defaults to 150ms when the env var is unset", () => {
    assert.equal(getSendDelayMs(), 150);
  });

  test("defaults to 150ms when the env var is empty or whitespace", () => {
    process.env.MAIL_SEND_DELAY_MS = "";
    assert.equal(getSendDelayMs(), 150);

    process.env.MAIL_SEND_DELAY_MS = "   ";
    assert.equal(getSendDelayMs(), 150);
  });

  test("respects a valid override below the cap", () => {
    process.env.MAIL_SEND_DELAY_MS = "250";
    assert.equal(getSendDelayMs(), 250);
  });

  test("caps the configured value at 400ms", () => {
    process.env.MAIL_SEND_DELAY_MS = "5000";
    assert.equal(getSendDelayMs(), 400);

    // A value mistyped by an order of magnitude degrades to "slow", never to "batch never responds".
    process.env.MAIL_SEND_DELAY_MS = "1500";
    assert.equal(getSendDelayMs(), 400);
  });

  test("accepts exactly the cap without altering it", () => {
    process.env.MAIL_SEND_DELAY_MS = "400";
    assert.equal(getSendDelayMs(), 400);
  });

  test("falls back to the default for garbage and negative values", () => {
    for (const raw of ["abc", "12ms", "NaN", "-1", "-250", "Infinity"]) {
      process.env.MAIL_SEND_DELAY_MS = raw;
      assert.equal(getSendDelayMs(), 150, `expected default fallback for ${JSON.stringify(raw)}`);
    }
  });

  test("honours an explicit 0 as 'pacing disabled', not as a missing value", () => {
    process.env.MAIL_SEND_DELAY_MS = "0";
    assert.equal(getSendDelayMs(), 0);
  });
});

describe("createSendThrottle pacing", () => {
  test("does not sleep before the first send", async () => {
    const { sleep, calls } = recordingSleep();
    const throttle = createSendThrottle(150, sleep);

    await throttle();

    assert.deepEqual(calls, []);
  });

  test("a single-recipient batch never sleeps", async () => {
    const { sleep, calls } = recordingSleep();

    await runBatch(1, 150, sleep);

    assert.deepEqual(calls, []);
  });

  test("an N-recipient batch sleeps exactly N-1 times", async () => {
    for (const recipientCount of [2, 3, 10, 100]) {
      const { sleep, calls } = recordingSleep();

      await runBatch(recipientCount, 150, sleep);

      assert.equal(
        calls.length,
        recipientCount - 1,
        `expected ${recipientCount - 1} gaps for ${recipientCount} recipients`,
      );
    }
  });

  test("sleeps for the configured delay on every gap", async () => {
    const { sleep, calls } = recordingSleep();

    await runBatch(4, 250, sleep);

    assert.deepEqual(calls, [250, 250, 250]);
  });

  test("a zero delay disables pacing entirely", async () => {
    const { sleep, calls } = recordingSleep();

    await runBatch(50, 0, sleep);

    assert.deepEqual(calls, []);
  });

  test("each throttle instance paces independently", async () => {
    const { sleep, calls } = recordingSleep();

    // A second batch must not inherit the first batch's "already sent one" state, otherwise its
    // opening send would be delayed for no reason.
    await runBatch(2, 150, sleep);
    await runBatch(2, 150, sleep);

    assert.deepEqual(calls, [150, 150]);
  });

  test("reads the env-derived delay when none is passed", async () => {
    const original = process.env.MAIL_SEND_DELAY_MS;
    process.env.MAIL_SEND_DELAY_MS = "300";
    try {
      const { sleep, calls } = recordingSleep();
      // The default parameter is evaluated per call, so this picks up the env value set above.
      const throttle = createSendThrottle(undefined, sleep);

      await throttle();
      await throttle();

      assert.deepEqual(calls, [300]);
    } finally {
      if (original === undefined) delete process.env.MAIL_SEND_DELAY_MS;
      else process.env.MAIL_SEND_DELAY_MS = original;
    }
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { mapSettledWithConcurrency } from "../src/shared/mapWithConcurrency";

/**
 * The settled variant exists because of a trap: bounding an unbounded `Promise.allSettled` fan-out
 * with the plain `mapWithConcurrency` silently swaps in `Promise.all` semantics, so one item's
 * rejection discards every result. Both digest crons need per-recipient isolation, and both had
 * written the same wrapper by hand before it moved here.
 */

test("settled map: one rejection does not discard the other results", async () => {
  const results = await mapSettledWithConcurrency([1, 2, 3, 4], 2, async (n) => {
    if (n === 2) throw new Error("boom");
    return n * 10;
  });

  assert.equal(results.length, 4);
  assert.deepEqual(
    results.map((r) => (r.status === "fulfilled" ? r.value : "rejected")),
    [10, "rejected", 30, 40],
  );
});

test("settled map: a rejection is reported at its own index, so callers can name the item", async () => {
  // Both crons log "failed for assistant X" by indexing the input with the result's position.
  // Compacting out failures would silently misattribute every log line after the first one.
  const results = await mapSettledWithConcurrency([1, 2, 3], 3, async (n) => {
    if (n === 1) throw new Error("first item failed");
    return n;
  });

  assert.equal(results[0].status, "rejected");
  assert.equal((results[0] as PromiseRejectedResult).reason.message, "first item failed");
  assert.equal(results[1].status, "fulfilled");
});

test("settled map: never runs more than `limit` at once", async () => {
  let inFlight = 0;
  let maxInFlight = 0;

  await mapSettledWithConcurrency(Array.from({ length: 50 }, (_, i) => i), 5, async () => {
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    // A macrotask: a microtask yield would let a sequential loop look concurrent.
    await new Promise((resolve) => setTimeout(resolve, 0));
    inFlight--;
    return true;
  });

  assert.ok(maxInFlight <= 5, `observed ${maxInFlight} in flight`);
  assert.ok(maxInFlight > 1, `work must still overlap; observed ${maxInFlight}`);
});

test("settled map: input order is preserved even when slots finish out of order", async () => {
  // Results are indexed, not pushed, so a fast item cannot overtake a slow one in the output.
  const results = await mapSettledWithConcurrency([30, 10, 20], 3, async (delay) => {
    await new Promise((resolve) => setTimeout(resolve, delay));
    return delay;
  });

  assert.deepEqual(
    results.map((r) => (r.status === "fulfilled" ? r.value : null)),
    [30, 10, 20],
  );
});

test("settled map: an empty input does no work and returns nothing", async () => {
  let calls = 0;
  const results = await mapSettledWithConcurrency([], 5, async () => {
    calls++;
    return true;
  });

  assert.deepEqual(results, []);
  assert.equal(calls, 0);
});

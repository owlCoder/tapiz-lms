import assert from "node:assert/strict";
import test from "node:test";
import { drainBackgroundTasks, runInBackground } from "../src/Infrastructure/background/backgroundTask";

test("drainBackgroundTasks waits for work accepted by the standalone server", async () => {
  let finished = false;
  runInBackground("test", new Promise<void>((resolve) => {
    setImmediate(() => {
      finished = true;
      resolve();
    });
  }));

  await drainBackgroundTasks();

  assert.equal(finished, true);
});

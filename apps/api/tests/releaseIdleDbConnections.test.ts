import assert from "node:assert/strict";
import { test } from "node:test";
import { pool, releaseIdleDbConnections } from "../src/Infrastructure/db/index";

type FakeClient = { ended: boolean; end: (cb?: () => void) => void };
const fakeClient = (): FakeClient => ({ ended: false, end(cb) { this.ended = true; cb?.(); } });

test("closes idle pooled connections and leaves checked-out ones alone", async () => {
  const internals = pool as unknown as { _idle: Array<{ client: unknown; timeoutId?: NodeJS.Timeout }>; _clients: unknown[] };
  const idle = fakeClient();
  const busy = fakeClient();
  internals._clients.push(idle, busy);
  internals._idle.push({ client: idle });

  await releaseIdleDbConnections();

  assert.equal(idle.ended, true);
  assert.equal(busy.ended, false);
  assert.equal(internals._idle.length, 0);
  assert.deepEqual(internals._clients, [busy]);
  internals._clients.length = 0;
});

test("is a no-op when nothing is idle", async () => {
  await releaseIdleDbConnections();
});

import assert from "node:assert/strict";
import test, { after } from "node:test";
import { getValkeyClient, setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";

const originalUrl = process.env.VALKEY_URL;

after(() => {
  setValkeyClient(null);
  if (originalUrl === undefined) delete process.env.VALKEY_URL;
  else process.env.VALKEY_URL = originalUrl;
});

test("plain redis URLs do not enable TLS for a private VPS network", () => {
  process.env.VALKEY_URL = "redis://valkey:6379";
  setValkeyClient(null);

  const client = getValkeyClient();

  assert.equal(client.options.tls, undefined);
  client.disconnect();
});

test("rediss URLs retain certificate validation for managed Valkey", () => {
  process.env.VALKEY_URL = "rediss://managed.example:6380";
  setValkeyClient(null);

  const client = getValkeyClient();

  assert.deepEqual(client.options.tls, { rejectUnauthorized: true });
  client.disconnect();
});

test("an unset URL preserves the existing localhost fallback used by isolated tests", () => {
  delete process.env.VALKEY_URL;
  setValkeyClient(null);

  const client = getValkeyClient();

  assert.equal(client.options.tls, undefined);
  client.disconnect();
});

test("commands queue only until the first connection attempt settles, then fail fast", async () => {
  process.env.VALKEY_URL = "redis://127.0.0.1:1";
  setValkeyClient(null);

  const client = getValkeyClient();
  assert.equal(client.options.enableOfflineQueue, true);

  const failed = new Promise<void>((resolve) => client.once("error", () => resolve()));
  const queued = client.get("probe").catch(() => "rejected");
  await failed;
  // The first connection failed: from here on a command must be rejected immediately
  // so the caller's DB fallback runs, instead of waiting on the queue.
  assert.equal(client.options.enableOfflineQueue, false);
  client.disconnect();
  assert.equal(await queued, "rejected");
});

test("a reconnect after a healthy connection (server idle timeout) queues again; one after a failure does not", () => {
  process.env.VALKEY_URL = "redis://127.0.0.1:1";
  setValkeyClient(null);
  const client = getValkeyClient();

  client.emit("ready");
  assert.equal(client.options.enableOfflineQueue, false);
  client.emit("reconnecting");
  assert.equal(client.options.enableOfflineQueue, true);

  client.emit("error", new Error("connect ECONNREFUSED"));
  assert.equal(client.options.enableOfflineQueue, false);
  client.emit("reconnecting");
  assert.equal(client.options.enableOfflineQueue, false);
  client.disconnect();
});

test("a client left idle past the stale threshold is replaced before the next command", (t) => {
  process.env.VALKEY_URL = "redis://127.0.0.1:1";
  setValkeyClient(null);
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });

  const first = getValkeyClient();
  t.mock.timers.tick(30_000);
  assert.equal(getValkeyClient(), first, "recently used client is reused");

  t.mock.timers.tick(61_000);
  const second = getValkeyClient();
  assert.notEqual(second, first, "idle client is replaced");
  assert.equal(first.status, "end");
  assert.equal(second.options.enableOfflineQueue, true, "fresh client queues across its handshake");
  second.disconnect();
});

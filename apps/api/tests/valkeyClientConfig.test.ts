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

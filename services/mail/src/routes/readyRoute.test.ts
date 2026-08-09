import { test } from "node:test";
import assert from "node:assert/strict";
import { createReadyRouter } from "./readyRoute";
import { verifySmtp } from "../core/mailer";

test("GET /api/ready reports ready when SMTP verification succeeds", async () => {
  const app = createReadyRouter(async () => true);
  const response = await app.request("/");

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ready", checks: { smtp: true } });
});

test("GET /api/ready reports not_ready without exposing transport details", async () => {
  const app = createReadyRouter(async () => false);
  const response = await app.request("/");

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "not_ready", checks: { smtp: false } });
});

test("SMTP verification treats transport failures and timeouts as not ready", async () => {
  assert.equal(await verifySmtp(20, async () => { throw new Error("secret transport detail"); }), false);
  assert.equal(await verifySmtp(20, () => new Promise(() => {})), false);
});

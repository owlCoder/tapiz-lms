import assert from "node:assert/strict";
import test from "node:test";
import { buildWebhookSignature, decryptWebhookSecret, encryptWebhookSecret, generateWebhookSecret, signaturesEqual, validateWebhookTarget } from "../src/Application/services/webhook/webhookSecurity";

test("webhook secrets round-trip through AES-GCM and are not plaintext", () => {
  const previous = process.env.INTEGRATION_SECRET_KEY;
  process.env.INTEGRATION_SECRET_KEY = "test-only-integration-key";
  try {
    const secret = generateWebhookSecret();
    const ciphertext = encryptWebhookSecret(secret);
    assert.notEqual(ciphertext, secret);
    assert.equal(decryptWebhookSecret(ciphertext), secret);
  } finally {
    if (previous === undefined) delete process.env.INTEGRATION_SECRET_KEY;
    else process.env.INTEGRATION_SECRET_KEY = previous;
  }
});

test("webhook HMAC signatures include timestamp and body", () => {
  const signature = buildWebhookSignature("secret", 1_725_000_000, '{"ok":true}');
  assert.match(signature, /^v1=[0-9a-f]{64}$/);
  assert.equal(signaturesEqual(signature, buildWebhookSignature("secret", 1_725_000_000, '{"ok":true}')), true);
  assert.equal(signaturesEqual(signature, buildWebhookSignature("secret", 1_725_000_001, '{"ok":true}')), false);
});

test("webhook target validation rejects local/private targets and non-HTTPS URLs", async () => {
  await assert.rejects(() => validateWebhookTarget("http://example.com"));
  await assert.rejects(() => validateWebhookTarget("https://localhost/callback"));
  await assert.rejects(() => validateWebhookTarget("https://127.0.0.1/callback"));
  await assert.rejects(() => validateWebhookTarget("https://[::ffff:127.0.0.1]/callback"));
  await assert.rejects(() => validateWebhookTarget("https://192.168.1.10/callback"));
});

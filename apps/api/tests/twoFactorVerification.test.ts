import assert from "node:assert/strict";
import { test } from "node:test";
import * as bcrypt from "bcrypt";
import type { Redis } from "ioredis";

process.env.JWT_SECRET = "test-secret";

const EMAIL = "assistant@uns.ac.rs";
const SECRET = "JBSWY3DPEHPK3PXP";
const RECOVERY = "A3F2C1B4E7";

function fakeValkey() {
  const store = new Map<string, string>();
  const client = {
    status: "ready",
    async get(key: string) { return store.get(key) ?? null; },
    async setex(key: string, _ttl: number, value: string) { store.set(key, value); return "OK"; },
    async set(key: string, value: string, ..._args: unknown[]) {
      if (store.has(key)) return null;
      store.set(key, value);
      return "OK";
    },
    async del(...keys: string[]) { return keys.filter((k) => store.delete(k)).length; },
    async incr(key: string) { const next = Number(store.get(key) ?? 0) + 1; store.set(key, String(next)); return next; },
    async expire() { return 1; },
  };
  return { store, client: client as unknown as Redis };
}

async function buildService(recoveryHashes: string[] = []) {
  const [{ setValkeyClient }, { TwoFactorService }] = await Promise.all([
    import("../src/Infrastructure/cache/valkeyClient"),
    import("../src/Application/services/auth/twofa/TwoFactorService"),
  ]);
  const valkey = fakeValkey();
  setValkeyClient(valkey.client);
  let lookups = 0;
  const assistant = { id: 7, email: EMAIL, totpSecret: SECRET, totpRecoveryCodes: JSON.stringify(recoveryHashes) };
  const assistantRepo = {
    async findById() { lookups++; return { ok: true, value: assistant }; },
    async findByEmail() { lookups++; return { ok: true, value: assistant }; },
    async update() { return { ok: true, value: assistant }; },
  };
  const studentRepo = { async findByEmail() { lookups++; return { ok: true, value: null }; } };
  const logger = { info() {}, warn() {}, error() {} };
  const service = new TwoFactorService(
    studentRepo as never, assistantRepo as never, { async send2FACode() {} } as never, logger, {} as never,
  );
  return { service, valkey, lookups: () => lookups, assistant };
}

async function currentTotp(): Promise<string> {
  const { buildTotp } = await import("../src/Infrastructure/utils/totpHelper");
  return buildTotp(SECRET).generate();
}

async function issuedEmailCode(): Promise<string> {
  const [{ getReadyValkeyClient }, { cacheKey }] = await Promise.all([
    import("../src/Infrastructure/cache/valkeyClient"), import("../src/shared/cacheKey"),
  ]);
  const raw = await (await getReadyValkeyClient()).get(cacheKey("2fa", EMAIL));
  return (JSON.parse(raw!) as { code: string }).code;
}

test("a valid TOTP without a password challenge is rejected and never reaches the user tables", async () => {
  const { service, lookups } = await buildService();
  const result = await service.verifyCode(EMAIL, await currentTotp());
  assert.equal(result.ok, false);
  assert.equal(lookups(), 0);
});

test("a TOTP challenge is consumed on success and the same code cannot be replayed", async () => {
  const { service } = await buildService();
  const code = await currentTotp();
  await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  const first = await service.verifyCode(EMAIL, code);
  assert.deepEqual(first, { ok: true, value: { id: 7, role: "assistant" } });

  assert.equal((await service.verifyCode(EMAIL, code)).ok, false, "no challenge left");

  await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert.equal((await service.verifyCode(EMAIL, code)).ok, false, "a new challenge does not revive a used code");
});

test("a challenge is discarded after five wrong guesses, even if the next guess is right", async () => {
  const { service } = await buildService();
  await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  const code = await issuedEmailCode();
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) assert.equal((await service.verifyCode(EMAIL, wrong)).ok, false);
  assert.equal((await service.verifyCode(EMAIL, code)).ok, false);
});

test("a fresh password step restores the attempt budget", async () => {
  const { service } = await buildService();
  await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  for (let i = 0; i < 4; i++) await service.verifyCode(EMAIL, "000000");
  await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  const code = await issuedEmailCode();
  for (let i = 0; i < 4; i++) await service.verifyCode(EMAIL, code === "000000" ? "111111" : "000000");
  assert.equal((await service.verifyCode(EMAIL, code)).ok, true);
});

test("a 10-character recovery code completes a TOTP challenge once, case-insensitively", async () => {
  const { service } = await buildService([await bcrypt.hash(RECOVERY, 4)]);
  await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert.equal((await service.verifyCode(EMAIL, RECOVERY.toLowerCase())).ok, true);
  await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert.equal((await service.verifyCode(EMAIL, RECOVERY)).ok, false, "a used recovery code is gone");
});

test("verify-2fa accepts a 6-digit code or a 10-character recovery code and nothing else", async () => {
  const { verify2faSchema } = await import("../src/presentation/schemas/auth/authSchemas");
  const ok = (code: string) => verify2faSchema.safeParse({ email: EMAIL, code }).success;
  assert.equal(ok("123456"), true);
  assert.equal(ok(RECOVERY), true);
  assert.equal(ok(" a3f2c1b4e7 "), true);
  assert.equal(ok("12345"), false);
  assert.equal(ok("1234567"), false);
  assert.equal(ok("A3F2C1B4EZ"), false);
});

test("the password rule counts UTF-8 bytes, so text bcrypt would truncate is refused", async () => {
  const { passwordSchema } = await import("../src/presentation/schemas/auth/authSchemas");
  assert.equal(passwordSchema.safeParse("ž".repeat(36)).success, true, "72 bytes fits");
  assert.equal(passwordSchema.safeParse("ž".repeat(36) + "A").success, false, "73 bytes in 37 characters");
  assert.equal(passwordSchema.safeParse("ж".repeat(37)).success, false, "Cyrillic is 2 bytes per letter");
  assert.equal(passwordSchema.safeParse("🙂".repeat(19)).success, false, "emoji are 4 bytes");
  assert.equal(passwordSchema.safeParse("a".repeat(72)).success, true);
});

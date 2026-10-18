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
    async eval(_script: string, _keys: number, key: string, token: string) {
      return store.get(key) === token && store.delete(key) ? 1 : 0;
    },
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
    async findById() { lookups++; return { ok: true, value: { ...assistant } }; },
    async findByEmail() { lookups++; return { ok: true, value: { ...assistant } }; },
    async update(updated: typeof assistant) { Object.assign(assistant, updated); return { ok: true, value: { ...assistant } }; },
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

async function issuedEmailCode(challengeToken: string): Promise<string> {
  const [{ getReadyValkeyClient }, { cacheKey }] = await Promise.all([
    import("../src/Infrastructure/cache/valkeyClient"), import("../src/shared/cacheKey"),
  ]);
  const raw = await (await getReadyValkeyClient()).get(cacheKey("2fa", EMAIL, (await import("node:crypto")).createHash("sha256").update(challengeToken).digest("hex")));
  return (JSON.parse(raw!) as { code: string }).code;
}

test("a valid TOTP without a password challenge is rejected and never reaches the user tables", async () => {
  const { service, lookups } = await buildService();
  const result = await service.verifyCode(EMAIL, await currentTotp(), "0".repeat(64));
  assert.equal(result.ok, false);
  assert.equal(lookups(), 0);
});

test("a TOTP challenge is consumed on success and the same code cannot be replayed", async () => {
  const { service } = await buildService();
  let token = "";
  const code = await currentTotp();
  { const issued = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  const first = await service.verifyCode(EMAIL, code, token);
  assert.deepEqual(first, { ok: true, value: { id: 7, role: "assistant" } });

  assert.equal((await service.verifyCode(EMAIL, code, token)).ok, false, "no challenge left");

  { const issued = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  assert.equal((await service.verifyCode(EMAIL, code, token)).ok, false, "a new challenge does not revive a used code");
});

test("a challenge is discarded after five wrong guesses, even if the next guess is right", async () => {
  const { service } = await buildService();
  let token = "";
  { const issued = await service.sendCode(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  const code = await issuedEmailCode(token);
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) assert.equal((await service.verifyCode(EMAIL, wrong, token)).ok, false);
  assert.equal((await service.verifyCode(EMAIL, code, token)).ok, false);
});

test("a fresh password step restores the attempt budget", async () => {
  const { service } = await buildService();
  let token = "";
  { const issued = await service.sendCode(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  for (let i = 0; i < 4; i++) await service.verifyCode(EMAIL, "000000", token);
  { const issued = await service.sendCode(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  const code = await issuedEmailCode(token);
  for (let i = 0; i < 4; i++) await service.verifyCode(EMAIL, code === "000000" ? "111111" : "000000", token);
  assert.equal((await service.verifyCode(EMAIL, code, token)).ok, true);
});

test("a 10-character recovery code completes a TOTP challenge once, case-insensitively", async () => {
  const { service } = await buildService([await bcrypt.hash(RECOVERY, 4)]);
  let token = "";
  { const issued = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  assert.equal((await service.verifyCode(EMAIL, RECOVERY.toLowerCase(), token)).ok, true);
  { const issued = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" }); assert(issued.ok); token = issued.value; }
  assert.equal((await service.verifyCode(EMAIL, RECOVERY, token)).ok, false, "a used recovery code is gone");
});

test("verify-2fa accepts a 6-digit code or a 10-character recovery code and nothing else", async () => {
  const { verify2faSchema } = await import("../src/presentation/schemas/auth/authSchemas");
  const ok = (code: string) => verify2faSchema.safeParse({ email: EMAIL, code, challengeToken: "a".repeat(64) }).success;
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

test("a password challenge cannot be borrowed by knowing only the email and TOTP", async () => {
  const { service, lookups, valkey } = await buildService();
  const challenge = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert(challenge.ok);
  assert.match(challenge.value, /^[a-f0-9]{64}$/);
  const code = await currentTotp();
  for (const token of ["", "bad", "0".repeat(64)]) {
    assert.equal((await service.verifyCode(EMAIL, code, token)).ok, false);
  }
  assert.equal((await service.verifyCode("other@uns.ac.rs", code, challenge.value)).ok, false);
  assert.equal(lookups(), 0, "invalid challenges never query an account");
  assert.equal([...valkey.store.keys()].some(k => k.includes(challenge.value)), false, "cache keys do not disclose the credential");
  assert.equal((await service.verifyCode(EMAIL, code, challenge.value)).ok, true);
});

test("parallel password challenges have separate credentials and attempt budgets", async () => {
  const { service } = await buildService();
  const a = await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  const b = await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  assert(a.ok && b.ok);
  assert.notEqual(a.value, b.value);
  const aCode = await issuedEmailCode(a.value);
  const bCode = await issuedEmailCode(b.value);
  const wrong = aCode === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await service.verifyCode(EMAIL, wrong, a.value);
  assert.equal((await service.verifyCode(EMAIL, aCode, a.value)).ok, false);
  assert.equal((await service.verifyCode(EMAIL, bCode, b.value)).ok, true);
});

test("concurrent successful email verifications consume a challenge exactly once", async () => {
  const { service } = await buildService();
  const challenge = await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  assert(challenge.ok);
  const code = await issuedEmailCode(challenge.value);
  const results = await Promise.all(Array.from({ length: 3 }, () => service.verifyCode(EMAIL, code, challenge.value)));
  assert.equal(results.filter(r => r.ok).length, 1);
});

test("a missing or expired cache entry cannot complete the password step", async () => {
  const { service, valkey, lookups } = await buildService();
  const challenge = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert(challenge.ok);
  valkey.store.clear();
  assert.equal((await service.verifyCode(EMAIL, await currentTotp(), challenge.value)).ok, false);
  assert.equal(lookups(), 0);
});

test("one recovery code cannot complete two concurrent password challenges", async () => {
  const { service } = await buildService([await bcrypt.hash(RECOVERY, 4)]);
  const a = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  const b = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert(a.ok && b.ok);
  const results = await Promise.all([a.value, b.value].map(token => service.verifyCode(EMAIL, RECOVERY, token)));
  assert.equal(results.filter(r => r.ok).length, 1);
});

test("parallel uses of different recovery codes cannot resurrect either consumed code", async () => {
  const other = "F1E2D3C4B5";
  const { service, assistant, valkey } = await buildService(await Promise.all([RECOVERY, other].map(code => bcrypt.hash(code, 4))));
  const a = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  const b = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert(a.ok && b.ok);
  const results = await Promise.all([service.verifyCode(EMAIL, RECOVERY, a.value), service.verifyCode(EMAIL, other, b.value)]);
  assert.equal(results.filter(r => r.ok).length, 1);
  const pendingCode = results[0].ok ? other : RECOVERY;
  const retry = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
  assert(retry.ok);
  assert.equal((await service.verifyCode(EMAIL, pendingCode, retry.value)).ok, true);
  assert.deepEqual(JSON.parse(assistant.totpRecoveryCodes), []);
  valkey.store.clear(); // replay markers eventually expire; the persistent list must still reject both
  for (const code of [RECOVERY, other]) {
    const challenge = await service.storeIdentity(EMAIL, { id: 7, role: "assistant" });
    assert(challenge.ok);
    assert.equal((await service.verifyCode(EMAIL, code, challenge.value)).ok, false);
  }
});

test("email verification never accepts a ten-character code with the correct six-digit prefix", async () => {
  const { service } = await buildService();
  const challenge = await service.sendCode(EMAIL, { id: 7, role: "assistant" });
  assert(challenge.ok);
  const code = await issuedEmailCode(challenge.value);
  assert.equal((await service.verifyCode(EMAIL, `${code}ABCD`, challenge.value)).ok, false);
  assert.equal((await service.verifyCode(EMAIL, code, challenge.value)).ok, true);
});

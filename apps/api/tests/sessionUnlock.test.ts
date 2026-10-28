import assert from "node:assert/strict";
import { test } from "node:test";
import { LoginService } from "../src/Application/services/auth/LoginService";
import { Ok, ErrCode } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";
import type { UserRole } from "../src/Domain/types";

function fixture(role: UserRole, account: { passwordHash: string; isActive: boolean } | null = { passwordHash: "hash", isActive: true }) {
  const calls: number[] = [];
  const service = Object.create(LoginService.prototype) as LoginService;
  const forbidden = () => { throw new Error("Unlock must not log in, mint tokens, or start 2FA"); };
  const repo = { findById: async (id: number) => { calls.push(id); return Ok(account); } };
  Object.assign(service, {
    assistantRepo: role === "assistant" ? repo : { findById: forbidden },
    facultyManagerRepo: role === "faculty_manager" ? repo : { findById: forbidden },
    superAdminRepo: role === "super_admin" ? repo : { findById: forbidden },
    tokenBuilder: { comparePasswordOrDummy: async (password: string, hash?: string) => password === "correct" && hash === "hash" },
    twoFactorService: { sendCode: forbidden, storeIdentity: forbidden },
    loginCandidateRepo: { findCandidatesByEmail: forbidden },
    strategies: [{ tryLogin: forbidden }],
  });
  return { service, calls };
}

for (const role of ["assistant", "faculty_manager", "super_admin"] as const) {
  test(`unlock verifies only the authenticated ${role} account without 2FA`, async () => {
    const { service, calls } = fixture(role);
    assert.deepEqual(await service.verifySessionPassword(42, role, "correct"), Ok(undefined));
    assert.deepEqual(calls, [42]);
  });
}

test("wrong unlock password does not produce an expired-session 401", async () => {
  const { service } = fixture("assistant");
  const result = await service.verifySessionPassword(42, "assistant", "wrong");
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 400);
    assert.equal(result.error.code, MessageCode.INVALID_CREDENTIALS);
  }
});

test("missing and inactive accounts cannot unlock", async () => {
  for (const account of [null, { passwordHash: "hash", isActive: false }]) {
    const { service } = fixture("assistant", account);
    assert.equal((await service.verifySessionPassword(42, "assistant", "correct")).ok, false);
  }
});

test("student sessions cannot use staff unlock", async () => {
  const { service, calls } = fixture("student");
  assert.deepEqual(await service.verifySessionPassword(42, "student", "correct"), ErrCode(MessageCode.UNSUPPORTED_ROLE));
  assert.deepEqual(calls, []);
});

test("repository errors fail closed", async () => {
  const { service } = fixture("assistant");
  const failure = ErrCode(MessageCode.USER_NOT_FOUND);
  Object.assign(service, { assistantRepo: { findById: async () => failure } });
  assert.deepEqual(await service.verifySessionPassword(42, "assistant", "correct"), failure);
});

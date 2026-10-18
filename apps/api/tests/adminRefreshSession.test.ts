import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import type {
  IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken,
} from "../src/Domain/repositories/auth/IRefreshTokenRepository";
import type { ILoginService } from "../src/Domain/services/auth/ILoginService";
import type { LoginResult } from "../src/Domain/dto/auth/LoginResult";
import type { Result } from "../src/shared/result";

/**
 * A super admin gets a rotating refresh session only from the Android admin app
 * (`x-tapiz-client: android-admin`). The web keeps its 8-hour staff session with no silent
 * refresh, so a browser sign-in must never come back with a refresh token.
 *
 * Config reads the secrets at module load, so the services are imported after the env is set.
 */
async function load() {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  process.env.JWT_REFRESH_EXPIRY = "7d";
  const { RefreshTokenService } = await import("../src/Application/services/auth/token/RefreshTokenService");
  const { AuthService } = await import("../src/Application/services/auth/AuthService");
  const { ANDROID_ADMIN_CLIENT } = await import("../src/Domain/types");
  return { RefreshTokenService, AuthService, ANDROID_ADMIN_CLIENT };
}

function fakeRepo(): IRefreshTokenRepository {
  const rows = new Map<string, StoredRefreshToken>();
  return {
    async create(token: NewRefreshToken) {
      const row = {
        id: rows.size + 1, jti: token.jti, userId: token.userId, role: token.role,
        familyId: token.familyId, clientName: token.clientName ?? null, familyCreatedAt: token.familyCreatedAt ?? new Date(),
        replacedBy: null, usedAt: null, revokedAt: null, expiresAt: token.expiresAt, createdAt: new Date(),
      } as StoredRefreshToken;
      rows.set(token.jti, row);
      return row;
    },
    async findByJti(jti) { return rows.get(jti) ?? null; },
    async markUsed(jti, replacedBy, usedAt) {
      const row = rows.get(jti);
      if (!row || row.usedAt || row.revokedAt) return false;
      row.usedAt = usedAt; row.replacedBy = replacedBy;
      return true;
    },
    async revokeAllForUser() { return 0; },
    async revoke() {},
    async listActiveFamilies() { return []; },
    async revokeFamily() { return false; },
    async revokeOtherFamilies() { return 0; },
    async isFamilyRevoked() { return false; },
    async deleteExpiredBefore() { return 0; },
    async deleteForUser() { return 0; },
  } as IRefreshTokenRepository;
}

function adminToken(): string {
  return jwt.sign({ sub: 1, role: "super_admin", email: "superadmin@example.com" }, "access-test-secret", { expiresIn: "8h" });
}

function loginService(refreshCalls: string[]): ILoginService {
  const ok = (): Result<LoginResult> => ({ ok: true, value: { token: adminToken(), role: "super_admin", firstName: "A", lastName: "B" } as LoginResult });
  return {
    login: async () => ok(),
    verify2FA: async () => ok(),
    refreshToken: async (_userId: number, role: string) => { refreshCalls.push(role); return ok(); },
  } as unknown as ILoginService;
}

async function makeAuth(refreshCalls: string[] = []) {
  const { RefreshTokenService, AuthService, ANDROID_ADMIN_CLIENT } = await load();
  const refresh = new RefreshTokenService(fakeRepo());
  const never = {} as never;
  return { auth: new AuthService(never, never, loginService(refreshCalls), never, never, refresh), ANDROID_ADMIN_CLIENT };
}

test("web sign-in of a super admin carries no refresh token", async () => {
  const { auth } = await makeAuth();
  const result = await auth.verify2FA("superadmin@example.com", "123456", "a".repeat(64), "Web browser");
  assert.ok(result.ok);
  assert.equal(result.value.refreshToken, undefined);
});

test("Android admin app sign-in gets a refresh session bound to the access token", async () => {
  const { auth, ANDROID_ADMIN_CLIENT } = await makeAuth();
  const result = await auth.verify2FA("superadmin@example.com", "123456", "a".repeat(64), ANDROID_ADMIN_CLIENT);
  assert.ok(result.ok);
  assert.ok(result.value.refreshToken, "the admin app must receive a refresh token");
  const claims = jwt.decode(result.value.token!) as { sessionFamilyId?: string };
  assert.ok(claims.sessionFamilyId, "the access token must name its session family so revocation reaches it");
});

test("the admin refresh token rotates and renews through the super admin strategy", async () => {
  const calls: string[] = [];
  const { auth, ANDROID_ADMIN_CLIENT } = await makeAuth(calls);
  const signedIn = await auth.verify2FA("superadmin@example.com", "123456", "a".repeat(64), ANDROID_ADMIN_CLIENT);
  assert.ok(signedIn.ok && signedIn.value.refreshToken);

  const renewed = await auth.refreshSession(signedIn.value.refreshToken, ANDROID_ADMIN_CLIENT);
  assert.ok(renewed.ok);
  assert.deepEqual(calls, ["super_admin"]);
  assert.ok(renewed.value.refreshToken && renewed.value.refreshToken !== signedIn.value.refreshToken);

  const replay = await auth.refreshSession(signedIn.value.refreshToken, ANDROID_ADMIN_CLIENT);
  assert.equal(replay.ok, false, "a spent admin refresh token is a replay");
});

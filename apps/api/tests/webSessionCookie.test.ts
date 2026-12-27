import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import type { IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken } from "../src/Domain/repositories/auth/IRefreshTokenRepository";
import type { ILoginService } from "../src/Domain/services/auth/ILoginService";
import type { UserRole } from "../src/Domain/types";

const ORIGIN = "http://localhost:5173";
const WEB = { "content-type": "application/json", "x-tapiz-session": "cookie", origin: ORIGIN };

async function app(role: UserRole) {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  process.env.JWT_REFRESH_EXPIRY = "7d";
  process.env.CLIENT_URL = ORIGIN;
  const { createAuthRouter } = await import("../src/presentation/routes/auth/authRoutes");
  const { AuthService } = await import("../src/Application/services/auth/AuthService");
  const { RefreshTokenService } = await import("../src/Application/services/auth/token/RefreshTokenService");

  const rows = new Map<string, StoredRefreshToken>();
  const repo = {
    async create(token: NewRefreshToken) {
      const row = {
        id: rows.size + 1, jti: token.jti, userId: token.userId, role: token.role, familyId: token.familyId,
        clientName: token.clientName ?? null, familyCreatedAt: token.familyCreatedAt ?? new Date(),
        replacedBy: null, usedAt: null, revokedAt: null, expiresAt: token.expiresAt, createdAt: new Date(),
      } as StoredRefreshToken;
      rows.set(token.jti, row);
      return row;
    },
    async findByJti(jti: string) { return rows.get(jti) ?? null; },
    async markUsed(jti: string, replacedBy: string, usedAt: Date) {
      const row = rows.get(jti);
      if (!row || row.usedAt || row.revokedAt) return false;
      row.usedAt = usedAt; row.replacedBy = replacedBy;
      return true;
    },
    async revoke(jti: string, at: Date) { const row = rows.get(jti); if (row) row.revokedAt = at; },
    async revokeAllForUser() { return 0; },
    async listActiveFamilies() { return []; },
  } as unknown as IRefreshTokenRepository;

  const signedIn = async () => ({
    ok: true as const,
    value: { token: jwt.sign({ sub: 7, role, email: "a@b.rs" }, "access-test-secret", { expiresIn: "8h" }), role, firstName: "Ana", lastName: "Anić" },
  });
  const loginService = { login: signedIn, refreshToken: signedIn } as unknown as ILoginService;
  const Ctor = AuthService as unknown as new (...deps: unknown[]) => InstanceType<typeof AuthService>;
  const router = createAuthRouter(new Ctor({}, {}, loginService, {}, {}, new RefreshTokenService(repo)));

  const call = (path: string, headers: Record<string, string>, body: unknown = {}) =>
    router.request(path, { method: "POST", headers, body: JSON.stringify(body) });
  const signIn = (headers: Record<string, string> = WEB) => call("/login", headers, { email: "a@b.rs", password: "Lozinka123!" });
  return { call, signIn, rows };
}

const cookieOf = (response: Response) => response.headers.get("set-cookie")?.split(";")[0] ?? "";

for (const role of ["student", "faculty_manager"] as const) {
  test(`${role}: the web app gets the refresh token only as an httpOnly cookie`, async () => {
    const { signIn, call } = await app(role);
    const response = await signIn();
    const body = await response.json() as { token: string; refreshToken?: string };
    assert.equal(response.status, 200);
    assert.equal(body.refreshToken, undefined);
    const cookie = response.headers.get("set-cookie") ?? "";
    assert.match(cookie, /^tapiz_refresh=.+HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    const claims = jwt.decode(body.token) as { exp: number; iat: number; web: boolean };
    assert.equal(claims.exp - claims.iat, 3600);

    const renewed = await call("/refresh", { ...WEB, cookie: cookieOf(response) });
    assert.equal(renewed.status, 200);
    assert.notEqual(cookieOf(renewed), cookieOf(response));
  });
}

test("a foreign origin cannot use the cookie", async () => {
  const { signIn, call } = await app("student");
  const cookie = cookieOf(await signIn());
  const response = await call("/refresh", { ...WEB, origin: "https://elsewhere.example", cookie });
  assert.equal(response.status, 403);
});

test("the Android apps still receive the token in the body", async () => {
  const { signIn } = await app("student");
  const response = await signIn({ "content-type": "application/json", "x-tapiz-client": "android" });
  assert.equal(typeof (await response.json() as { refreshToken?: string }).refreshToken, "string");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("staff browsers stop renewing after a working day", async () => {
  const { signIn, call, rows } = await app("faculty_manager");
  const cookie = cookieOf(await signIn());
  for (const row of rows.values()) row.familyCreatedAt = new Date(Date.now() - 9 * 60 * 60 * 1000);
  const response = await call("/refresh", { ...WEB, cookie });
  assert.equal(response.status, 401);
});

test("sign-out revokes the session and clears the cookie", async () => {
  const { signIn, call } = await app("student");
  const cookie = cookieOf(await signIn());
  const out = await call("/logout", { ...WEB, cookie });
  assert.equal(out.status, 204);
  assert.match(out.headers.get("set-cookie") ?? "", /tapiz_refresh=;.*Max-Age=0/);
  assert.equal((await call("/refresh", { ...WEB, cookie })).status, 401);
});

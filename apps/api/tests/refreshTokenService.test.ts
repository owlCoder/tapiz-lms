import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";

test("refresh tokens are scoped, verifiable session credentials", async () => {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  process.env.JWT_REFRESH_EXPIRY = "7d";

  const { RefreshTokenService } = await import("../src/Application/services/auth/token/RefreshTokenService");
  const service = new RefreshTokenService();
  const token = service.issue({ userId: 42, role: "student" });

  assert.deepEqual(service.verify(token), { userId: 42, role: "student" });

  const claims = jwt.verify(token, process.env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
  assert.equal(claims.tokenUse, "refresh");
  assert.equal(claims.aud, "tapiz-session-refresh");
  assert.ok((claims.exp ?? 0) - (claims.iat ?? 0) >= 6 * 24 * 60 * 60);
});

test("refresh credentials are rejected by normal API authentication", async () => {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";

  const [{ RefreshTokenService }, { authenticate }] = await Promise.all([
    import("../src/Application/services/auth/token/RefreshTokenService"),
    import("../src/Presentation/middleware/auth"),
  ]);
  const app = new Hono();
  app.get("/protected", authenticate, (c) => c.json({ ok: true }));
  const refreshToken = new RefreshTokenService().issue({ userId: 42, role: "student" });

  const response = await app.request("/protected", {
    headers: { authorization: `Bearer ${refreshToken}` },
  });

  assert.equal(response.status, 401);
});

test("access and malformed tokens cannot be used as refresh tokens", async () => {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";

  const { RefreshTokenService } = await import("../src/Application/services/auth/token/RefreshTokenService");
  const service = new RefreshTokenService();
  const accessToken = jwt.sign(
    { sub: 42, role: "student" },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  assert.equal(service.verify(accessToken), null);
  assert.equal(service.verify("not-a-jwt"), null);
});

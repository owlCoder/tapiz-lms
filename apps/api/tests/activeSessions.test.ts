import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken } from "../src/Domain/repositories/auth/IRefreshTokenRepository";

function repo() {
  const rows: StoredRefreshToken[] = [];
  return {
    rows,
    async create(value: NewRefreshToken) {
      const row = { id: rows.length + 1, ...value, replacedBy: null, usedAt: null, revokedAt: null, createdAt: new Date(), clientName: value.clientName ?? null, lastSeenAt: new Date(), familyCreatedAt: value.familyCreatedAt ?? new Date() } as StoredRefreshToken;
      rows.push(row); return row;
    },
    async findByJti(jti: string) { return rows.find((row) => row.jti === jti) ?? null; },
    async markUsed() { return true; }, async revokeAllForUser() { return 0; }, async revoke() {},
    async listActiveFamilies(userId: number, role: StoredRefreshToken["role"]) {
      return [...new Map(rows.filter((row) => row.userId === userId && row.role === role && !row.revokedAt).map((row) => [row.familyId, { id: row.familyId, clientName: row.clientName, createdAt: row.familyCreatedAt, lastSeenAt: row.lastSeenAt, expiresAt: row.expiresAt }])).values()];
    },
    async revokeFamily(userId: number, role: StoredRefreshToken["role"], familyId: string) { const before = rows.some((r) => r.userId === userId && r.role === role && r.familyId === familyId && !r.revokedAt); rows.filter((r) => r.userId === userId && r.role === role && r.familyId === familyId).forEach((r) => { r.revokedAt = new Date(); }); return before; },
    async revokeOtherFamilies(userId: number, role: StoredRefreshToken["role"], keep: string) { const target = rows.filter((r) => r.userId === userId && r.role === role && r.familyId !== keep && !r.revokedAt); target.forEach((r) => { r.revokedAt = new Date(); }); return target.length; },
    async isFamilyRevoked(userId: number, role: StoredRefreshToken["role"], familyId: string) { return rows.some((r) => r.userId === userId && r.role === role && r.familyId === familyId && r.revokedAt != null); },
    async deleteExpiredBefore() { return 0; }, async deleteForUser() { return 0; },
  };
}

test("active sessions expose only opaque family DTOs and self-scoped revocation", async () => {
  process.env.JWT_SECRET = "access-test-secret"; process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  const { RefreshTokenService } = await import("../src/Application/services/auth/token/RefreshTokenService");
  const store = repo(); const service = new RefreshTokenService(store as unknown as IRefreshTokenRepository);
  const first = await service.issueSession({ userId: 1, role: "student" }, { clientName: "Web browser" });
  await service.issueSession({ userId: 1, role: "student" }, { familyId: first.familyId, clientName: "Web browser" });
  const other = await service.issueSession({ userId: 1, role: "student" }, { clientName: "Mobile browser" });
  const sessions = await service.listActiveSessions({ userId: 1, role: "student" }, first.familyId);
  assert.equal(sessions.length, 2); assert.ok(sessions.every((session) => !Object.keys(session).some((key) => /token|jti|hash/i.test(key))));
  await service.revokeOtherSessions({ userId: 1, role: "student" }, first.familyId);
  assert.equal((await service.listActiveSessions({ userId: 1, role: "student" })).some((s) => s.id === other.familyId), false);
});

test("revoked family access JWT is rejected immediately while the preserved current family remains valid", async () => {
  process.env.JWT_SECRET = "access-test-secret";
  const [{ configureSessionFamilyAccess }, { authenticate }] = await Promise.all([
    import("../src/Application/services/auth/token/sessionFamilyAccess"), import("../src/presentation/middleware/auth"),
  ]);
  const revoked = "44444444-4444-4444-8444-444444444444";
  const current = "55555555-5555-4555-8555-555555555555";
  configureSessionFamilyAccess(async (_userId, _role, familyId) => familyId === revoked);
  const app = new Hono(); app.get("/protected", authenticate, (context) => context.json({ ok: true }));
  const tokenFor = (familyId: string) => jwt.sign({ sub: 7, role: "student", sessionFamilyId: familyId }, process.env.JWT_SECRET!);
  assert.equal((await app.request("/protected", { headers: { authorization: `Bearer ${tokenFor(revoked)}` } })).status, 401);
  assert.equal((await app.request("/protected", { headers: { authorization: `Bearer ${tokenFor(current)}` } })).status, 200);
});

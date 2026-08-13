import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type {
  IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken,
} from "../src/Domain/repositories/auth/IRefreshTokenRepository";
import type { UserRole } from "../src/Domain/types";

/**
 * In-memory stand-in for the token store.
 *
 * `markUsed` reproduces the conditional update that the real repository relies on for
 * concurrency: it only succeeds when the row is neither spent nor revoked. Without that, the
 * reuse tests below would pass against a store that is not actually safe.
 */
class FakeRefreshTokenRepo implements IRefreshTokenRepository {
  readonly rows = new Map<string, StoredRefreshToken>();
  private nextId = 1;

  async create(token: NewRefreshToken): Promise<StoredRefreshToken> {
    const row: StoredRefreshToken = {
      id: this.nextId++,
      jti: token.jti,
      userId: token.userId,
      role: token.role,
      replacedBy: null,
      usedAt: null,
      revokedAt: null,
      expiresAt: token.expiresAt,
      createdAt: new Date(),
    };
    this.rows.set(token.jti, row);
    return row;
  }

  async findByJti(jti: string): Promise<StoredRefreshToken | null> {
    return this.rows.get(jti) ?? null;
  }

  async markUsed(jti: string, replacedBy: string, usedAt: Date): Promise<boolean> {
    const row = this.rows.get(jti);
    if (!row || row.usedAt || row.revokedAt) return false;
    row.usedAt = usedAt;
    row.replacedBy = replacedBy;
    return true;
  }

  async revokeAllForUser(userId: number, role: UserRole, revokedAt: Date): Promise<number> {
    let n = 0;
    for (const row of this.rows.values()) {
      if (row.userId === userId && row.role === role && !row.revokedAt) {
        row.revokedAt = revokedAt;
        n++;
      }
    }
    return n;
  }

  async revoke(jti: string, revokedAt: Date): Promise<void> {
    const row = this.rows.get(jti);
    if (row && !row.revokedAt) row.revokedAt = revokedAt;
  }

  async listActiveFamilies() { return []; }
  async revokeFamily() { return false; }
  async revokeOtherFamilies() { return 0; }
  async isFamilyRevoked() { return false; }

  async deleteExpiredBefore(cutoff: Date): Promise<number> {
    let n = 0;
    for (const [jti, row] of this.rows) {
      if (row.expiresAt < cutoff) { this.rows.delete(jti); n++; }
    }
    return n;
  }

  async deleteForUser(userId: number, role: UserRole): Promise<number> {
    let n = 0;
    for (const [jti, row] of this.rows) {
      if (row.userId === userId && row.role === role) { this.rows.delete(jti); n++; }
    }
    return n;
  }
}

function setSecrets() {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  process.env.JWT_REFRESH_EXPIRY = "7d";
}

async function loadService() {
  setSecrets();
  return (await import("../src/Application/services/auth/token/RefreshTokenService")).RefreshTokenService;
}

test("refresh tokens are scoped, verifiable session credentials", async () => {
  const RefreshTokenService = await loadService();
  const service = new RefreshTokenService();
  const token = await service.issue({ userId: 42, role: "student" });

  assert.deepEqual(service.verify(token), { userId: 42, role: "student" });

  const claims = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as jwt.JwtPayload;
  assert.equal(claims.tokenUse, "refresh");
  assert.equal(claims.aud, "tapiz-session-refresh");
  assert.ok((claims.exp ?? 0) - (claims.iat ?? 0) >= 6 * 24 * 60 * 60);
});

test("refresh credentials are rejected by normal API authentication", async () => {
  setSecrets();
  const [{ RefreshTokenService }, { authenticate }] = await Promise.all([
    import("../src/Application/services/auth/token/RefreshTokenService"),
    import("../src/presentation/middleware/auth"),
  ]);
  const app = new Hono();
  app.get("/protected", authenticate, (c) => c.json({ ok: true }));
  const refreshToken = await new RefreshTokenService().issue({ userId: 42, role: "student" });

  const response = await app.request("/protected", {
    headers: { authorization: `Bearer ${refreshToken}` },
  });

  assert.equal(response.status, 401);
});

test("access and malformed tokens cannot be used as refresh tokens", async () => {
  const RefreshTokenService = await loadService();
  const service = new RefreshTokenService();
  const accessToken = jwt.sign({ sub: 42, role: "student" }, process.env.JWT_SECRET!, {
    expiresIn: "8h",
  });

  assert.equal(service.verify(accessToken), null);
  assert.equal(service.verify("not-a-jwt"), null);
});

// ── Rotation and reuse detection (#158) ───────────────────────────────────────

test("issuing a token records its jti in the store", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const token = await service.issue({ userId: 7, role: "student" });
  const jti = (jwt.decode(token) as jwt.JwtPayload).jti as string;

  assert.equal(repo.rows.size, 1);
  assert.ok(repo.rows.has(jti), "the issued token's jti must be stored");
});

test("consuming a token once succeeds and marks it spent", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const token = await service.issue({ userId: 7, role: "student" });
  const result = await service.consume(token);

  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.identity, { userId: 7, role: "student" });

  const jti = (jwt.decode(token) as jwt.JwtPayload).jti as string;
  assert.ok(repo.rows.get(jti)?.usedAt, "a consumed token must be marked spent");
  assert.ok(repo.rows.get(jti)?.replacedBy, "a consumed token must record its successor");
});

/** The core of #158: a second presentation of a spent token is a replay, not an expiry. */
test("consuming the same token twice is reported as reuse", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const token = await service.issue({ userId: 7, role: "student" });
  const first = await service.consume(token);
  const second = await service.consume(token);

  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.reason, "reused");
});

/**
 * Once a token is known to have leaked, the successor may be in the attacker's hands too, so
 * the whole family goes. This is the behaviour that signs the real user out everywhere, and it
 * is intended.
 */
test("a detected reuse revokes every live token for that account", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const first = await service.issue({ userId: 7, role: "student" });
  const second = await service.issue({ userId: 7, role: "student" });
  await service.consume(first);

  // Replay of the already-spent token.
  const replay = await service.consume(first);
  assert.equal(replay.ok, false);

  const secondJti = (jwt.decode(second) as jwt.JwtPayload).jti as string;
  assert.ok(repo.rows.get(secondJti)?.revokedAt, "sibling tokens must be revoked after a reuse");

  const afterRevocation = await service.consume(second);
  assert.equal(afterRevocation.ok, false, "a revoked token must not be consumable");
});

/** One account's reuse must not sign out a different account. */
test("family revocation is scoped to the account that was replayed", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const victim = await service.issue({ userId: 7, role: "student" });
  const bystander = await service.issue({ userId: 8, role: "student" });

  await service.consume(victim);
  await service.consume(victim);

  const bystanderJti = (jwt.decode(bystander) as jwt.JwtPayload).jti as string;
  assert.equal(repo.rows.get(bystanderJti)?.revokedAt ?? null, null);
  assert.equal((await service.consume(bystander)).ok, true);
});

/**
 * Same user id in a different role is a different account: `(user_id, role)` is the key, and
 * collapsing it to `user_id` would sign out an unrelated person who shares the integer.
 */
test("family revocation does not cross roles", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const student = await service.issue({ userId: 7, role: "student" });
  const assistant = await service.issue({ userId: 7, role: "assistant" });

  await service.consume(student);
  await service.consume(student);

  const assistantJti = (jwt.decode(assistant) as jwt.JwtPayload).jti as string;
  assert.equal(repo.rows.get(assistantJti)?.revokedAt ?? null, null);
});

/**
 * A signed, unexpired token we never issued is invalid rather than reuse. Treating it as reuse
 * would let anyone holding a leaked signing secret sign an arbitrary account out at will.
 */
test("an unknown but validly signed token is invalid, not reuse", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const orphan = await new RefreshTokenService().issue({ userId: 7, role: "student" });
  const result = await service.consume(orphan);

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "invalid");
});

test("explicit revoke prevents a later consume", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const token = await service.issue({ userId: 7, role: "student" });
  await service.revoke(token);

  const result = await service.consume(token);
  assert.equal(result.ok, false);
});

/**
 * Without a store the service must keep working exactly as before, so the code can deploy
 * before its migration is applied instead of failing every refresh in between.
 */
test("without a store, consume falls back to stateless verification", async () => {
  const RefreshTokenService = await loadService();
  const service = new RefreshTokenService();

  const token = await service.issue({ userId: 7, role: "student" });
  assert.equal((await service.consume(token)).ok, true);
  // No rotation without a store, so a second use is still accepted rather than flagged.
  assert.equal((await service.consume(token)).ok, true);
  assert.equal((await service.consume("not-a-jwt")).ok, false);
});

test("a token minted for one account cannot be consumed as another", async () => {
  const RefreshTokenService = await loadService();
  const repo = new FakeRefreshTokenRepo();
  const service = new RefreshTokenService(repo);

  const token = await service.issue({ userId: 7, role: "student" });
  const result = await service.consume(token);

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.identity.userId, 7);
    assert.equal(result.identity.role, "student");
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";

import type {
  IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken,
} from "../src/Domain/repositories/auth/IRefreshTokenRepository";

/**
 * Config reads these at module load, and static imports are hoisted above any assignment here, so
 * the service is imported dynamically after the env is set — same approach as
 * `refreshTokenService.test.ts`.
 */
async function loadService() {
  process.env.JWT_SECRET = "access-test-secret";
  process.env.JWT_REFRESH_SECRET = "refresh-test-secret";
  process.env.JWT_REFRESH_EXPIRY = "7d";
  return (await import("../src/Application/services/auth/token/RefreshTokenService")).RefreshTokenService;
}

/**
 * The rotation chain (#158) must be walkable: `replaced_by` on a spent token has to name a token
 * that was really issued.
 *
 * WHY THIS NEEDED A TEST: `consume` reserved a successor id and wrote it to `replaced_by`, then the
 * caller issued the replacement with a freshly generated id of its own. Both halves worked, so
 * rotation and reuse detection behaved correctly and every existing test passed — but the column
 * recorded an id that was never minted and appears in no row. Nothing in the app reads
 * `replaced_by` today, which is exactly why the drift could persist unnoticed; the moment it is
 * read (incident response tracing a leaked token to the sessions that followed it) it would answer
 * with a dead end.
 */

function jtiOf(token: string): string {
  return JSON.parse(Buffer.from(token.split(".")[1], "base64").toString()).jti;
}

/** In-memory store with the real `markUsed` semantics: the conditional update is the whole point. */
function fakeRepo() {
  const rows = new Map<string, StoredRefreshToken>();
  const repo: IRefreshTokenRepository = {
    async create(token: NewRefreshToken) {
      const row: StoredRefreshToken = {
        id: rows.size + 1, jti: token.jti, userId: token.userId, role: token.role,
        replacedBy: null, usedAt: null, revokedAt: null,
        expiresAt: token.expiresAt, createdAt: new Date(),
      };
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
    async revokeAllForUser(userId, role, revokedAt) {
      let n = 0;
      for (const row of rows.values()) {
        if (row.userId === userId && row.role === role && !row.revokedAt) { row.revokedAt = revokedAt; n++; }
      }
      return n;
    },
    async revoke(jti, revokedAt) {
      const row = rows.get(jti);
      if (row && !row.revokedAt) row.revokedAt = revokedAt;
    },
    async listActiveFamilies() { return []; },
    async revokeFamily() { return false; },
    async revokeOtherFamilies() { return 0; },
    async isFamilyRevoked() { return false; },
    async deleteExpiredBefore() { return 0; },
    async deleteForUser() { return 0; },
  };
  return { repo, rows };
}

test("rotation: replaced_by names the token that was actually issued", async () => {
  const { repo, rows } = fakeRepo();
  const RefreshTokenService = await loadService();
  const svc = new RefreshTokenService(repo);

  const first = await svc.issue({ userId: 7, role: "student" });
  const firstJti = jtiOf(first);

  const consumed = await svc.consume(first);
  assert.ok(consumed.ok);
  assert.ok(consumed.successorJti, "consume must hand back the successor id it reserved");

  // The caller issues the replacement under that reserved id, which is what `refreshSession` does.
  const second = await svc.issue({ userId: 7, role: "student" }, consumed.successorJti);

  assert.equal(jtiOf(second), rows.get(firstJti)!.replacedBy, "the chain must point at the real successor");
  assert.ok(rows.has(rows.get(firstJti)!.replacedBy!), "the successor must exist in the store");
});

test("rotation: a chain of three refreshes is walkable end to end", async () => {
  const { repo, rows } = fakeRepo();
  const RefreshTokenService = await loadService();
  const svc = new RefreshTokenService(repo);

  let token = await svc.issue({ userId: 3, role: "assistant" });
  const issued = [jtiOf(token)];
  for (let i = 0; i < 3; i++) {
    const consumed = await svc.consume(token);
    assert.ok(consumed.ok);
    token = await svc.issue({ userId: 3, role: "assistant" }, consumed.successorJti);
    issued.push(jtiOf(token));
  }

  // Follow replaced_by from the first token and expect to arrive at every later one in order.
  const walked = [issued[0]];
  for (let cursor = rows.get(issued[0])!.replacedBy; cursor; cursor = rows.get(cursor)?.replacedBy ?? null) {
    walked.push(cursor);
  }
  assert.deepEqual(walked, issued);
});

test("rotation: the live token still works and the spent one is still a detected replay", async () => {
  // Guards the fix against buying a tidy audit column at the cost of the security behaviour.
  const { repo } = fakeRepo();
  const RefreshTokenService = await loadService();
  const svc = new RefreshTokenService(repo);

  const first = await svc.issue({ userId: 9, role: "student" });
  const consumed = await svc.consume(first);
  assert.ok(consumed.ok);
  const second = await svc.issue({ userId: 9, role: "student" }, consumed.successorJti);

  const replay = await svc.consume(first);
  assert.equal(replay.ok, false);
  assert.equal(!replay.ok && replay.reason, "reused");

  // Family revocation on reuse must also kill the successor.
  const afterRevoke = await svc.consume(second);
  assert.equal(afterRevoke.ok, false);
});

test("login still mints a fresh id when no successor is supplied", async () => {
  const { repo, rows } = fakeRepo();
  const RefreshTokenService = await loadService();
  const svc = new RefreshTokenService(repo);

  const a = await svc.issue({ userId: 1, role: "student" });
  const b = await svc.issue({ userId: 1, role: "student" });

  assert.notEqual(jtiOf(a), jtiOf(b));
  assert.equal(rows.size, 2);
  assert.equal(rows.get(jtiOf(a))!.replacedBy, null, "a token that starts a chain replaces nothing");
});

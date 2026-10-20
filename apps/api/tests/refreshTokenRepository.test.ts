import assert from "node:assert/strict";
import { test } from "node:test";
import type { Db } from "../src/Infrastructure/db";
import { RefreshTokenRepository } from "../src/Infrastructure/repositories/auth/RefreshTokenRepository";
import "./testLifecycle";

test("RefreshTokenRepository.create: writes both required session timestamps and preserves a rotating family start", async () => {
  let inserted: Record<string, unknown> | undefined;
  let transactionCount = 0;
  const dbRow = () => ({
    ...inserted,
    id: 1,
    replacedBy: null,
    usedAt: null,
    revokedAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
  });
  const tx = {
    insert: () => ({
      values: (value: Record<string, unknown>) => {
        inserted = value;
        return { $returningId: async () => [{ id: 1 }] };
      },
    }),
    select: () => ({
      from: () => ({
        where: () => ({ for: async () => [dbRow()] }),
      }),
    }),
  };
  const db = {
    transaction: async (fn: (transaction: typeof tx) => Promise<unknown>) => {
      transactionCount += 1;
      return fn(tx);
    },
  } as unknown as Db;
  const familyCreatedAt = new Date("2026-01-01T00:00:00Z");
  await new RefreshTokenRepository(db).create({
    jti: "jti", userId: 7, role: "student", familyId: "11111111-1111-4111-8111-111111111111",
    clientName: "Web browser", expiresAt: new Date("2026-01-08T00:00:00Z"), familyCreatedAt,
  });
  assert.equal(transactionCount, 1, "insert and read-back must share a transaction");
  assert.equal(inserted?.familyCreatedAt, familyCreatedAt);
  assert.ok(inserted?.lastSeenAt instanceof Date, "last_seen_at must be written for migrated tables without a DB default");
});

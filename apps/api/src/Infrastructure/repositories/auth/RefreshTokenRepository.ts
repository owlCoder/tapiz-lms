import { and, asc, desc, eq, gt, isNotNull, isNull, lt, max, ne } from "drizzle-orm";
import type { Db } from "../../db/index";
import { refreshTokens } from "../../db/schema";
import type { UserRole } from "../../../Domain/types";
import type {
  IRefreshTokenRepository, NewRefreshToken, RevokedSessionFamily, StoredRefreshToken,
} from "../../../Domain/repositories/auth/IRefreshTokenRepository";

type RefreshTokenDbRow = typeof refreshTokens.$inferSelect;

function rowToToken(row: RefreshTokenDbRow): StoredRefreshToken {
  return {
    id: row.id,
    jti: row.jti,
    userId: row.userId,
    role: row.role as UserRole,
    replacedBy: row.replacedBy ?? null,
    usedAt: row.usedAt ?? null,
    revokedAt: row.revokedAt ?? null,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    familyId: row.familyId,
    clientName: row.clientName ?? null,
    lastSeenAt: row.lastSeenAt,
    familyCreatedAt: row.familyCreatedAt,
  };
}

export class RefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly db: Db) {}

  async create(token: NewRefreshToken): Promise<StoredRefreshToken> {
    // The additive migration backfills legacy rows but deliberately does not depend on a DB
    // default for newly inserted timestamps. Set both explicitly so a warm deployment against an
    // already-migrated table cannot insert NULL; rotation keeps the family's original start.
    const now = new Date();
    const [row] = await this.db.insert(refreshTokens).values({
      jti: token.jti,
      userId: token.userId,
      role: token.role,
      expiresAt: token.expiresAt,
      familyId: token.familyId,
      clientName: token.clientName ?? null,
      familyCreatedAt: token.familyCreatedAt ?? now,
      lastSeenAt: now,
    }).returning();
    return rowToToken(row);
  }

  async findByJti(jti: string): Promise<StoredRefreshToken | null> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.jti, jti))
      .limit(1);
    return row ? rowToToken(row) : null;
  }

  async markUsed(jti: string, replacedBy: string, usedAt: Date): Promise<boolean> {
    // The `usedAt IS NULL AND revokedAt IS NULL` guard is the concurrency control, not a
    // convenience: two requests presenting the same token both reach here, and Postgres lets
    // exactly one of them match. Reading first and then updating would let both through.
    const updated = await this.db
      .update(refreshTokens)
      .set({ usedAt, replacedBy })
      .where(and(
        eq(refreshTokens.jti, jti),
        isNull(refreshTokens.usedAt),
        isNull(refreshTokens.revokedAt),
      ))
      .returning({ id: refreshTokens.id });
    return updated.length > 0;
  }

  async revokeAllForUser(userId: number, role: UserRole, revokedAt: Date): Promise<number> {
    const revoked = await this.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(
        eq(refreshTokens.userId, userId),
        eq(refreshTokens.role, role),
        isNull(refreshTokens.revokedAt),
      ))
      .returning({ id: refreshTokens.id });
    return revoked.length;
  }

  async revoke(jti: string, revokedAt: Date): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.jti, jti), isNull(refreshTokens.revokedAt)));
  }

  async listActiveFamilies(userId: number, role: UserRole, now: Date) {
    // A bearer-only refresh can coexist briefly with its predecessor, so select the most recently
    // seen live token for each family instead of assuming exactly one row. PostgreSQL DISTINCT ON
    // keeps this set-based and prevents duplicate session cards.
    const rows = await this.db.selectDistinctOn([refreshTokens.familyId], {
      id: refreshTokens.familyId,
      clientName: refreshTokens.clientName,
      createdAt: refreshTokens.familyCreatedAt,
      lastSeenAt: refreshTokens.lastSeenAt,
      expiresAt: refreshTokens.expiresAt,
    }).from(refreshTokens).where(and(
      eq(refreshTokens.userId, userId), eq(refreshTokens.role, role), isNull(refreshTokens.usedAt),
      isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, now),
    )).orderBy(asc(refreshTokens.familyId), desc(refreshTokens.lastSeenAt));
    return rows.map((row) => ({ ...row, clientName: row.clientName ?? null }));
  }

  async revokeFamily(userId: number, role: UserRole, familyId: string, revokedAt: Date): Promise<boolean> {
    const revoked = await this.db.update(refreshTokens).set({ revokedAt }).where(and(
      eq(refreshTokens.userId, userId), eq(refreshTokens.role, role), eq(refreshTokens.familyId, familyId),
      isNull(refreshTokens.revokedAt),
    )).returning({ id: refreshTokens.id });
    return revoked.length > 0;
  }

  async revokeOtherFamilies(userId: number, role: UserRole, currentFamilyId: string, revokedAt: Date): Promise<number> {
    const revoked = await this.db.update(refreshTokens).set({ revokedAt }).where(and(
      eq(refreshTokens.userId, userId), eq(refreshTokens.role, role), ne(refreshTokens.familyId, currentFamilyId),
      isNull(refreshTokens.revokedAt),
    )).returning({ id: refreshTokens.id });
    return revoked.length;
  }

  async isFamilyRevoked(userId: number, role: UserRole, familyId: string): Promise<boolean> {
    const [row] = await this.db.select({ id: refreshTokens.id }).from(refreshTokens).where(and(
      eq(refreshTokens.userId, userId), eq(refreshTokens.role, role), eq(refreshTokens.familyId, familyId), isNotNull(refreshTokens.revokedAt),
    )).limit(1);
    return row !== undefined;
  }

  async listFamiliesRevokedSince(since: Date): Promise<RevokedSessionFamily[]> {
    const rows = await this.db
      .select({
        userId: refreshTokens.userId,
        role: refreshTokens.role,
        familyId: refreshTokens.familyId,
        revokedAt: max(refreshTokens.revokedAt),
      })
      .from(refreshTokens)
      .where(gt(refreshTokens.revokedAt, since))
      .groupBy(refreshTokens.userId, refreshTokens.role, refreshTokens.familyId);
    return rows.flatMap((row) => row.revokedAt
      ? [{ userId: row.userId, role: row.role as UserRole, familyId: row.familyId, revokedAt: row.revokedAt }]
      : []);
  }

  async deleteExpiredBefore(cutoff: Date): Promise<number> {
    const deleted = await this.db
      .delete(refreshTokens)
      .where(lt(refreshTokens.expiresAt, cutoff))
      .returning({ id: refreshTokens.id });
    return deleted.length;
  }

  async deleteForUser(userId: number, role: UserRole): Promise<number> {
    const deleted = await this.db
      .delete(refreshTokens)
      .where(and(eq(refreshTokens.userId, userId), eq(refreshTokens.role, role)))
      .returning({ id: refreshTokens.id });
    return deleted.length;
  }
}

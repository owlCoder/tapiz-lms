import { and, eq, isNull, lt } from "drizzle-orm";
import type { Db } from "../../db/index";
import { refreshTokens } from "../../db/schema";
import type { UserRole } from "../../../Domain/types";
import type {
  IRefreshTokenRepository, NewRefreshToken, StoredRefreshToken,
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
  };
}

export class RefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly db: Db) {}

  async create(token: NewRefreshToken): Promise<StoredRefreshToken> {
    const [row] = await this.db.insert(refreshTokens).values({
      jti: token.jti,
      userId: token.userId,
      role: token.role,
      expiresAt: token.expiresAt,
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

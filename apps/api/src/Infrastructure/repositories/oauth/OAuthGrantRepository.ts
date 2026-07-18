import { and, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/index";
import { oauthGrants } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import type { IOAuthGrantRepository, OAuthGrantDto } from "../../../Domain/repositories/oauth/IOAuthGrantRepository";
import type { UserRole } from "../../../Domain/types";

export class OAuthGrantRepository implements IOAuthGrantRepository {
  constructor(private readonly db: Db) {}

  async upsertActive(userId: number, role: UserRole, clientId: string): Promise<Result<{ id: number }>> {
    try {
      const [row] = await this.db.insert(oauthGrants)
        .values({ userId, role, clientId })
        .onConflictDoUpdate({
          target: [oauthGrants.userId, oauthGrants.role, oauthGrants.clientId],
          set: { lastUsedAt: new Date(), revokedAt: null },
        })
        .returning({ id: oauthGrants.id });
      return Ok({ id: row.id });
    } catch {
      return Err("Greška pri čuvanju OAuth ovlašćenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listActive(userId: number, role: UserRole): Promise<Result<OAuthGrantDto[]>> {
    try {
      const rows = await this.db.select({
        id: oauthGrants.id,
        clientId: oauthGrants.clientId,
        createdAt: oauthGrants.createdAt,
        lastUsedAt: oauthGrants.lastUsedAt,
      })
        .from(oauthGrants)
        .where(and(eq(oauthGrants.userId, userId), eq(oauthGrants.role, role), isNull(oauthGrants.revokedAt)))
        .orderBy(desc(oauthGrants.lastUsedAt));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju OAuth ovlašćenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async revoke(id: number, userId: number, role: UserRole): Promise<Result<boolean>> {
    try {
      const rows = await this.db.update(oauthGrants)
        .set({ revokedAt: new Date() })
        .where(and(
          eq(oauthGrants.id, id),
          eq(oauthGrants.userId, userId),
          eq(oauthGrants.role, role),
          isNull(oauthGrants.revokedAt),
        ))
        .returning({ id: oauthGrants.id });
      return Ok(rows.length > 0);
    } catch {
      return Err("Greška pri opozivu OAuth ovlašćenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

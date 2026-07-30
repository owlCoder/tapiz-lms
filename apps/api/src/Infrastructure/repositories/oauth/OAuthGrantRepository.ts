import { and, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/index";
import { oauthGrants } from "../../db/schema";
import { type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IOAuthGrantRepository, OAuthGrantDto } from "../../../Domain/repositories/oauth/IOAuthGrantRepository";
import type { UserRole } from "../../../Domain/types";
import { repoTry } from "../repoTry";

export class OAuthGrantRepository implements IOAuthGrantRepository {
  constructor(private readonly db: Db) {}

  upsertActive(userId: number, role: UserRole, clientId: string): Promise<Result<{ id: number }>> {
    return repoTry("OAuthGrantRepository.upsertActive", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.insert(oauthGrants)
        .values({ userId, role, clientId })
        .onConflictDoUpdate({
          target: [oauthGrants.userId, oauthGrants.role, oauthGrants.clientId],
          set: { lastUsedAt: new Date(), revokedAt: null },
        })
        .returning({ id: oauthGrants.id });
      return { id: row.id };
    });
  }

  listActive(userId: number, role: UserRole): Promise<Result<OAuthGrantDto[]>> {
    return repoTry("OAuthGrantRepository.listActive", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({
        id: oauthGrants.id,
        clientId: oauthGrants.clientId,
        createdAt: oauthGrants.createdAt,
        lastUsedAt: oauthGrants.lastUsedAt,
      })
        .from(oauthGrants)
        .where(and(eq(oauthGrants.userId, userId), eq(oauthGrants.role, role), isNull(oauthGrants.revokedAt)))
        .orderBy(desc(oauthGrants.lastUsedAt));
      return rows;
    });
  }

  revoke(id: number, userId: number, role: UserRole): Promise<Result<boolean>> {
    return repoTry("OAuthGrantRepository.revoke", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.update(oauthGrants)
        .set({ revokedAt: new Date() })
        .where(and(
          eq(oauthGrants.id, id),
          eq(oauthGrants.userId, userId),
          eq(oauthGrants.role, role),
          isNull(oauthGrants.revokedAt),
        ))
        .returning({ id: oauthGrants.id });
      return rows.length > 0;
    });
  }
}

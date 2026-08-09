import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { apiKeys } from "../../db/schema";
import type { IApiKeyRepository, ApiKeyLookupRow } from "../../../Domain/repositories/apiKey/IApiKeyRepository";
import { ApiKey, type ApiKeyScope } from "../../../Domain/models/ApiKey";
import type { CreateApiKeyDto } from "../../../Domain/dto/apiKey/CreateApiKeyDto";
import type { Result } from "../../../shared/result";

import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";

function toModel(row: typeof apiKeys.$inferSelect): ApiKey {
  return Object.assign(new ApiKey(), {
    id: row.id,
    name: row.name,
    keyPrefix: row.keyPrefix,
    universityId: row.universityId,
    facultyId: row.facultyId,
    scopes: row.scopes as ApiKeyScope[],
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt,
    revokedAt: row.revokedAt,
    requestCount: row.requestCount,
  });
}

export class ApiKeyRepository implements IApiKeyRepository {
  constructor(private readonly db: Db) {}

  list(scope: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey[]>> {
    return repoTry("ApiKeyRepository.list", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [];
      if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
      if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));

      const rows = await this.db
        .select()
        .from(apiKeys)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(apiKeys.createdAt));
      return rows.map(toModel);
    });
  }

  findById(id: number): Promise<Result<ApiKey | null>> {
    return repoTry("ApiKeyRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
      return row ? toModel(row) : null;
    });
  }

  findByPrefix(keyPrefix: string): Promise<Result<ApiKeyLookupRow | null>> {
    return repoTry("ApiKeyRepository.findByPrefix", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(apiKeys).where(and(eq(apiKeys.keyPrefix, keyPrefix), sql`length(${apiKeys.keyPrefix}) = 16`)).limit(1);
      if (!row) return null;
      return {
        id: row.id,
        keyHash: row.keyHash,
        universityId: row.universityId,
        facultyId: row.facultyId,
        scopes: row.scopes,
        revokedAt: row.revokedAt,
      };
    });
  }

  findByLegacyPrefix(keyPrefix: string): Promise<Result<ApiKeyLookupRow | null>> {
    return repoTry("ApiKeyRepository.findByLegacyPrefix", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(apiKeys).where(and(eq(apiKeys.keyPrefix, keyPrefix), sql`length(${apiKeys.keyPrefix}) = 10`)).limit(2);
      // A legacy collision cannot be safely disambiguated from the short prefix. Fail closed.
      if (rows.length !== 1) return null;
      const row = rows[0];
      if (!row) return null;
      return {
        id: row.id,
        keyHash: row.keyHash,
        universityId: row.universityId,
        facultyId: row.facultyId,
        scopes: row.scopes,
        revokedAt: row.revokedAt,
      };
    });
  }

  create(createdBy: number, dto: CreateApiKeyDto, keyHash: string, keyPrefix: string): Promise<Result<ApiKey>> {
    return repoTry("ApiKeyRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(apiKeys)
        .values({
          name: dto.name,
          keyHash,
          keyPrefix,
          universityId: dto.universityId ?? null,
          facultyId: dto.facultyId ?? null,
          scopes: dto.scopes,
          createdBy,
        })
        .returning();
      return toModel(row);
    });
  }

  revoke(id: number): Promise<Result<ApiKey | null>> {
    return repoTry("ApiKeyRepository.revoke", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .update(apiKeys)
        .set({ revokedAt: new Date() })
        .where(eq(apiKeys.id, id))
        .returning();
      return row ? toModel(row) : null;
    });
  }

  touchLastUsed(id: number): Promise<Result<void>> {
    return repoTry("ApiKeyRepository.touchLastUsed", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(apiKeys)
        .set({ lastUsedAt: new Date(), requestCount: sql`${apiKeys.requestCount} + 1` })
        .where(eq(apiKeys.id, id));
      return;
    });
  }
}

import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { apiKeys } from "../../db/schema";
import type { IApiKeyRepository, ApiKeyLookupRow } from "../../../Domain/repositories/apiKey/IApiKeyRepository";
import { ApiKey, type ApiKeyScope } from "../../../Domain/models/ApiKey";
import type { CreateApiKeyDto } from "../../../Domain/dto/apiKey/CreateApiKeyDto";
import type { Result } from "../../../shared/result";
import { Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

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

  async list(scope: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey[]>> {
    try {
      const conditions = [];
      if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
      if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));

      const rows = await this.db
        .select()
        .from(apiKeys)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(apiKeys.createdAt));
      return Ok(rows.map(toModel));
    } catch {
      return Err("Greška pri učitavanju API ključeva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<ApiKey | null>> {
    try {
      const [row] = await this.db.select().from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
      return Ok(row ? toModel(row) : null);
    } catch {
      return Err("Greška pri učitavanju API ključa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByPrefix(keyPrefix: string): Promise<Result<ApiKeyLookupRow | null>> {
    try {
      const [row] = await this.db.select().from(apiKeys).where(eq(apiKeys.keyPrefix, keyPrefix)).limit(1);
      if (!row) return Ok(null);
      return Ok({
        id: row.id,
        keyHash: row.keyHash,
        universityId: row.universityId,
        facultyId: row.facultyId,
        scopes: row.scopes,
        revokedAt: row.revokedAt,
      });
    } catch {
      return Err("Greška pri proveri API ključa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(createdBy: number, dto: CreateApiKeyDto, keyHash: string, keyPrefix: string): Promise<Result<ApiKey>> {
    try {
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
      return Ok(toModel(row));
    } catch {
      return Err("Greška pri kreiranju API ključa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async revoke(id: number): Promise<Result<ApiKey | null>> {
    try {
      const [row] = await this.db
        .update(apiKeys)
        .set({ revokedAt: new Date() })
        .where(eq(apiKeys.id, id))
        .returning();
      return Ok(row ? toModel(row) : null);
    } catch {
      return Err("Greška pri opozivanju API ključa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async touchLastUsed(id: number): Promise<Result<void>> {
    try {
      await this.db.update(apiKeys)
        .set({ lastUsedAt: new Date(), requestCount: sql`${apiKeys.requestCount} + 1` })
        .where(eq(apiKeys.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju API ključa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

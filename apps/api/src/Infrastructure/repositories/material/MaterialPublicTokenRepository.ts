import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materialPublicTokens } from "../../db/schema";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IMaterialPublicTokenRepository } from "../../../Domain/repositories/material/IMaterialPublicTokenRepository";
import { MaterialPublicToken } from "../../../Domain/models/MaterialPublicToken";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

export class MaterialPublicTokenRepository implements IMaterialPublicTokenRepository {
  constructor(private readonly db: Db) {}

  private toModel(row: typeof materialPublicTokens.$inferSelect): MaterialPublicToken {
    const m = new MaterialPublicToken();
    m.id = row.id;
    m.token = row.token;
    m.material_id = row.material_id;
    m.expires_at = row.expires_at ?? null;
    m.createdAt = row.created_at;
    return m;
  }

  upsert(materialId: number, expiresAt: Date | null): Promise<Result<MaterialPublicToken>> {
    return repoTry("MaterialPublicTokenRepository.upsert", MessageCode.INTERNAL_ERROR, async () => {
      const row = await this.db.transaction(async (tx) => {
        await tx.delete(materialPublicTokens).where(eq(materialPublicTokens.material_id, materialId));
        return insertAndReturn(tx, materialPublicTokens, { material_id: materialId, expires_at: expiresAt });
      });
      return this.toModel(row);
    });
  }

  findByMaterialId(materialId: number): Promise<Result<MaterialPublicToken | null>> {
    return repoTry("MaterialPublicTokenRepository.findByMaterialId", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(materialPublicTokens)
        .where(eq(materialPublicTokens.material_id, materialId)).limit(1);
      return rows[0] ? this.toModel(rows[0]) : null;
    });
  }

  findByToken(token: string): Promise<Result<MaterialPublicToken | null>> {
    return repoTry("MaterialPublicTokenRepository.findByToken", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(materialPublicTokens)
        .where(eq(materialPublicTokens.token, token)).limit(1);
      return rows[0] ? this.toModel(rows[0]) : null;
    });
  }

  deleteByMaterialId(materialId: number): Promise<Result<void>> {
    return repoTry("MaterialPublicTokenRepository.deleteByMaterialId", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(materialPublicTokens).where(eq(materialPublicTokens.material_id, materialId));
      return;
    });
  }
}

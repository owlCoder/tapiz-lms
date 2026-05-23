import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materialPublicTokens } from "../../db/schema";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import type { IMaterialPublicTokenRepository } from "../../../Domain/repositories/material/IMaterialPublicTokenRepository";
import type { MaterialPublicToken } from "../../../Domain/models/MaterialPublicToken";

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

  async upsert(materialId: number, expiresAt: Date | null): Promise<Result<MaterialPublicToken>> {
    try {
      await this.db.delete(materialPublicTokens).where(eq(materialPublicTokens.material_id, materialId));
      const [row] = await this.db.insert(materialPublicTokens)
        .values({ material_id: materialId, expires_at: expiresAt })
        .returning();
      return Ok(this.toModel(row));
    } catch {
      return Err("Greška pri kreiranju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByMaterialId(materialId: number): Promise<Result<MaterialPublicToken | null>> {
    try {
      const rows = await this.db.select().from(materialPublicTokens)
        .where(eq(materialPublicTokens.material_id, materialId)).limit(1);
      return Ok(rows[0] ? this.toModel(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByToken(token: string): Promise<Result<MaterialPublicToken | null>> {
    try {
      const rows = await this.db.select().from(materialPublicTokens)
        .where(eq(materialPublicTokens.token, token)).limit(1);
      return Ok(rows[0] ? this.toModel(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteByMaterialId(materialId: number): Promise<Result<void>> {
    try {
      await this.db.delete(materialPublicTokens).where(eq(materialPublicTokens.material_id, materialId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

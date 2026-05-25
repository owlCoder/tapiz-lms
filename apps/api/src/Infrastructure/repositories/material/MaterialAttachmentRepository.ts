import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materialAttachments } from "../../db/schema";
import { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { MaterialAttachmentDto } from "../../../Domain/dto/materials/MaterialAttachmentDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function rowToModel(row: typeof materialAttachments.$inferSelect): MaterialAttachment {
  return Object.assign(new MaterialAttachment(), row);
}

export class MaterialAttachmentRepository implements IMaterialAttachmentRepository {
  constructor(private readonly db: Db) {}

  async findByMaterial(materialId: number): Promise<Result<MaterialAttachmentDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(materialAttachments)
        .where(eq(materialAttachments.material_id, materialId));

      return Ok(rows.map(r => ({
        id:          r.id,
        material_id: r.material_id,
        fileId:      r.fileId,
        fileName:    r.fileName,
        mimeType:    r.mimeType,
        size:        r.size,
        uploadedAt:  r.uploadedAt,
      })));
    } catch {
      return Err("Greška pri učitavanju priloženih fajlova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<MaterialAttachmentDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(materialAttachments)
        .where(eq(materialAttachments.id, id))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const r = rows[0];
      return Ok({ id: r.id, material_id: r.material_id, fileId: r.fileId, fileName: r.fileName, mimeType: r.mimeType, size: r.size, uploadedAt: r.uploadedAt });
    } catch {
      return Err("Greška pri učitavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(materialId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<MaterialAttachment>> {
    try {
      const [row] = await this.db
        .insert(materialAttachments)
        .values({ material_id: materialId, fileId, fileName, mimeType, size })
        .returning();
      return Ok(rowToModel(row));
    } catch {
      return Err("Greška pri čuvanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, materialId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(materialAttachments)
        .where(and(eq(materialAttachments.id, id), eq(materialAttachments.material_id, materialId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

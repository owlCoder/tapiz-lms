import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materialAttachments } from "../../db/schema";
import { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { IMaterialAttachmentRepository } from "../../../Domain/repositories/material/IMaterialAttachmentRepository";
import type { MaterialAttachmentDto } from "../../../Domain/dto/materials/MaterialAttachmentDto";
import { MessageCode } from "../../../shared/errorCode";
import { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { deleteAndReturn, insertAndReturn } from "../shared/mysqlWrites";

function rowToModel(row: typeof materialAttachments.$inferSelect): MaterialAttachment {
  return Object.assign(new MaterialAttachment(), row);
}

export class MaterialAttachmentRepository implements IMaterialAttachmentRepository {
  constructor(private readonly db: Db) {}

  findByMaterial(materialId: number): Promise<Result<MaterialAttachmentDto[]>> {
    return repoTry("MaterialAttachmentRepository.findByMaterial", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(materialAttachments)
        .where(eq(materialAttachments.material_id, materialId));

      return rows.map(r => ({
        id:          r.id,
        material_id: r.material_id,
        fileId:      r.fileId,
        fileName:    r.fileName,
        mimeType:    r.mimeType,
        size:        r.size,
        uploadedAt:  r.uploadedAt,
      }));
    });
  }

  findById(id: number): Promise<Result<MaterialAttachmentDto | null>> {
    return repoTry("MaterialAttachmentRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(materialAttachments)
        .where(eq(materialAttachments.id, id))
        .limit(1);

      if (!rows[0]) return null;
      const r = rows[0];
      return { id: r.id, material_id: r.material_id, fileId: r.fileId, fileName: r.fileName, mimeType: r.mimeType, size: r.size, uploadedAt: r.uploadedAt };
    });
  }

  create(materialId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<MaterialAttachment>> {
    return repoTry("MaterialAttachmentRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, materialAttachments, { material_id: materialId, fileId, fileName, mimeType, size });
      return rowToModel(row);
    });
  }

  delete(id: number, materialId: number): Promise<Result<boolean>> {
    return repoTry("MaterialAttachmentRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await deleteAndReturn(this.db, materialAttachments, and(eq(materialAttachments.id, id), eq(materialAttachments.material_id, materialId)));
      return deleted.length > 0;
    });
  }
}

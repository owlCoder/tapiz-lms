import { eq, and, asc, desc, sql, count } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materials, materialAttachments } from "../../db/schema";
import { Material } from "../../../Domain/models/Material";
import type { IMaterialRepository, MaterialPage } from "../../../Domain/repositories/material/IMaterialRepository";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialAttachmentDto } from "../../../Domain/dto/materials/MaterialAttachmentDto";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function rowToMaterial(row: typeof materials.$inferSelect): Material {
  return Object.assign(new Material(), row);
}

function mapAttachment(a: typeof materialAttachments.$inferSelect): MaterialAttachmentDto {
  return {
    id:          a.id,
    material_id: a.material_id,
    fileId:      a.fileId,
    fileName:    a.fileName,
    mimeType:    a.mimeType,
    size:        a.size,
    uploadedAt:  a.uploadedAt,
  };
}

export class MaterialRepository implements IMaterialRepository {
  constructor(private readonly db: Db) {}

  async findBySubject(subjectId: number, page: number, limit: number): Promise<Result<MaterialPage>> {
    try {
      const condition = eq(materials.subject_id, subjectId);

      const [{ total }] = await this.db
        .select({ total: count() })
        .from(materials)
        .where(condition);

      const rows = await this.db
        .select({
          id:              materials.id,
          title:           materials.title,
          description:     materials.description,
          folder:          materials.folder,
          sortOrder:       materials.sortOrder,
          subject_id:      materials.subject_id,
          assistant_id:    materials.assistant_id,
          attachmentCount: sql<number>`(SELECT COUNT(*) FROM material_attachments WHERE material_id = ${materials.id})::int`,
          createdAt:       materials.createdAt,
          updatedAt:       materials.updatedAt,
        })
        .from(materials)
        .where(condition)
        .orderBy(asc(materials.folder), asc(materials.sortOrder), desc(materials.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);

      const materialIds = rows.map(r => r.id);
      const allAttachments = materialIds.length > 0
        ? await this.db
            .select()
            .from(materialAttachments)
            .where(sql`${materialAttachments.material_id} = ANY(ARRAY[${sql.join(materialIds.map(id => sql`${id}`), sql`, `)}]::int[])`)
        : [];

      const attachmentsByMaterial = new Map<number, typeof allAttachments>();
      for (const a of allAttachments) {
        const list = attachmentsByMaterial.get(a.material_id) ?? [];
        list.push(a);
        attachmentsByMaterial.set(a.material_id, list);
      }

      const data: MaterialSummaryDto[] = rows.map(r => ({
        ...r,
        attachments: (attachmentsByMaterial.get(r.id) ?? []).map(mapAttachment),
      }));

      return Ok({ data, total, totalPages: Math.ceil(total / limit), page });
    } catch {
      return Err("Greška pri učitavanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectGrouped(subjectId: number): Promise<Result<MaterialSummaryDto[]>> {
    try {
      const rows = await this.db
        .select({
          id:              materials.id,
          title:           materials.title,
          description:     materials.description,
          folder:          materials.folder,
          sortOrder:       materials.sortOrder,
          subject_id:      materials.subject_id,
          assistant_id:    materials.assistant_id,
          attachmentCount: sql<number>`(SELECT COUNT(*) FROM material_attachments WHERE material_id = ${materials.id})::int`,
          createdAt:       materials.createdAt,
          updatedAt:       materials.updatedAt,
        })
        .from(materials)
        .where(eq(materials.subject_id, subjectId))
        .orderBy(asc(materials.folder), asc(materials.sortOrder), desc(materials.createdAt));

      const materialIds = rows.map(r => r.id);
      const allAttachments = materialIds.length > 0
        ? await this.db
            .select()
            .from(materialAttachments)
            .where(sql`${materialAttachments.material_id} = ANY(ARRAY[${sql.join(materialIds.map(id => sql`${id}`), sql`, `)}]::int[])`)
        : [];

      const attachmentsByMaterial = new Map<number, typeof allAttachments>();
      for (const a of allAttachments) {
        const list = attachmentsByMaterial.get(a.material_id) ?? [];
        list.push(a);
        attachmentsByMaterial.set(a.material_id, list);
      }

      const data: MaterialSummaryDto[] = rows.map(r => ({
        ...r,
        attachments: (attachmentsByMaterial.get(r.id) ?? []).map(mapAttachment),
      }));

      return Ok(data);
    } catch {
      return Err("Greška pri učitavanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<MaterialDetailDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(materials)
        .where(eq(materials.id, id))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const m = rows[0];

      const attachmentRows = await this.db
        .select()
        .from(materialAttachments)
        .where(eq(materialAttachments.material_id, id));

      return Ok({
        id:           m.id,
        title:        m.title,
        description:  m.description,
        folder:       m.folder,
        sortOrder:    m.sortOrder,
        subject_id:   m.subject_id,
        assistant_id: m.assistant_id,
        attachments:  attachmentRows.map(mapAttachment),
        createdAt:    m.createdAt,
        updatedAt:    m.updatedAt,
      });
    } catch {
      return Err("Greška pri učitavanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>> {
    try {
      const [row] = await this.db
        .insert(materials)
        .values({
          title:        dto.title,
          description:  dto.description ?? "",
          folder:       dto.folder ?? "",
          subject_id:   subjectId,
          assistant_id: assistantId,
        })
        .returning();
      return Ok(rowToMaterial(row));
    } catch {
      return Err("Greška pri čuvanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdateMaterialDto): Promise<Result<Material>> {
    try {
      const values: Partial<typeof materials.$inferInsert> = { updatedAt: new Date() };
      if (dto.title       !== undefined) values.title       = dto.title;
      if (dto.description !== undefined) values.description = dto.description;
      if (dto.folder      !== undefined) values.folder      = dto.folder;
      if (dto.sortOrder   !== undefined) values.sortOrder   = dto.sortOrder;

      const [row] = await this.db
        .update(materials)
        .set(values)
        .where(and(eq(materials.id, id), eq(materials.assistant_id, assistantId)))
        .returning();

      if (!row) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      return Ok(rowToMaterial(row));
    } catch {
      return Err("Greška pri ažuriranju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    try {
      await this.db.transaction(async (tx) => {
        for (let i = 0; i < orderedIds.length; i++) {
          await tx
            .update(materials)
            .set({ sortOrder: i, updatedAt: new Date() })
            .where(and(eq(materials.id, orderedIds[i]), eq(materials.assistant_id, assistantId)));
        }
      });
      return Ok(undefined);
    } catch {
      return Err("Greška pri promeni redosleda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(materials)
        .where(and(eq(materials.id, id), eq(materials.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: materials.id })
        .from(materials)
        .where(and(eq(materials.id, id), eq(materials.assistant_id, assistantId)))
        .limit(1);
      return Ok(rows.length > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

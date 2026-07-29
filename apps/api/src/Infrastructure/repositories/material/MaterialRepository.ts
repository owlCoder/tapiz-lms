import { eq, and, asc, desc, sql, count, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { materials, materialAttachments } from "../../db/schema";
import { Material } from "../../../Domain/models/Material";
import type { IMaterialRepository, MaterialPage } from "../../../Domain/repositories/material/IMaterialRepository";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialAttachmentDto } from "../../../Domain/dto/materials/MaterialAttachmentDto";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";

/**
 * What a student is allowed to see of a subject's materials.
 *
 * `isPublished` is part of it: a material saved as a draft has no `publishAt`, so a window check
 * alone treats "never scheduled" as "published forever" and shows students work in progress —
 * including exam material an assistant has not released.
 */
function visibleCondition(subjectId: number) {
  return and(
    eq(materials.subject_id, subjectId),
    eq(materials.isPublished, true),
    sql`(${materials.publishAt} IS NULL OR ${materials.publishAt} <= NOW())`,
    sql`(${materials.expiresAt} IS NULL OR ${materials.expiresAt} > NOW())`,
  );
}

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

async function loadAttachmentsByMaterial(
  db: Db,
  materialIds: number[],
): Promise<Map<number, (typeof materialAttachments.$inferSelect)[]>> {
  const allAttachments = materialIds.length > 0
    ? await db
        .select()
        .from(materialAttachments)
        .where(sql`${materialAttachments.material_id} = ANY(ARRAY[${sql.join(materialIds.map(id => sql`${id}`), sql`, `)}]::int[])`)
    : [];

  const map = new Map<number, (typeof materialAttachments.$inferSelect)[]>();
  for (const a of allAttachments) {
    const list = map.get(a.material_id) ?? [];
    list.push(a);
    map.set(a.material_id, list);
  }
  return map;
}

export class MaterialRepository implements IMaterialRepository {
  constructor(private readonly db: Db) {}

  async findBySubject(subjectId: number, page: number, limit: number, visibleOnly = false): Promise<Result<MaterialPage>> {
    try {
      const condition = visibleOnly ? visibleCondition(subjectId) : eq(materials.subject_id, subjectId);

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: count() }).from(materials).where(condition),
        this.db
          .select({
            id:              materials.id,
            title:           materials.title,
            description:     materials.description,
            folder:          materials.folder,
            sortOrder:       materials.sortOrder,
            subject_id:      materials.subject_id,
            assistant_id:    materials.assistant_id,
            isPublished:     materials.isPublished,
            isLocked:        materials.isLocked,
            publishAt:       materials.publishAt,
            expiresAt:       materials.expiresAt,
            lockAfter:       materials.lockAfter,
            notifyOnPublish: materials.notifyOnPublish,
            attachmentCount: sql<number>`(SELECT COUNT(*) FROM material_attachments WHERE material_id = ${materials.id})::int`,
            createdAt:       materials.createdAt,
            updatedAt:       materials.updatedAt,
          })
          .from(materials)
          .where(condition)
          .orderBy(asc(materials.folder), asc(materials.sortOrder), desc(materials.createdAt))
          .limit(limit)
          .offset((page - 1) * limit),
      ]);

      const attachmentsByMaterial = await loadAttachmentsByMaterial(this.db, rows.map(r => r.id));

      const data: MaterialSummaryDto[] = rows.map(r => ({
        ...r,
        attachments: (attachmentsByMaterial.get(r.id) ?? []).map(mapAttachment),
      }));

      return Ok({ data, total, totalPages: Math.ceil(total / limit), page });
    } catch {
      return Err("Greška pri učitavanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySubjectGrouped(subjectId: number, visibleOnly = false): Promise<Result<MaterialSummaryDto[]>> {
    try {
      const condition = visibleOnly ? visibleCondition(subjectId) : eq(materials.subject_id, subjectId);

      const rows = await this.db
        .select({
          id:              materials.id,
          title:           materials.title,
          description:     materials.description,
          folder:          materials.folder,
          sortOrder:       materials.sortOrder,
          subject_id:      materials.subject_id,
          assistant_id:    materials.assistant_id,
          isPublished:     materials.isPublished,
          isLocked:        materials.isLocked,
          publishAt:       materials.publishAt,
          expiresAt:       materials.expiresAt,
          lockAfter:       materials.lockAfter,
          notifyOnPublish: materials.notifyOnPublish,
          attachmentCount: sql<number>`(SELECT COUNT(*) FROM material_attachments WHERE material_id = ${materials.id})::int`,
          createdAt:       materials.createdAt,
          updatedAt:       materials.updatedAt,
        })
        .from(materials)
        .where(condition)
        .orderBy(asc(materials.folder), asc(materials.sortOrder), desc(materials.createdAt));

      const attachmentsByMaterial = await loadAttachmentsByMaterial(this.db, rows.map(r => r.id));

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
        id:              m.id,
        title:           m.title,
        description:     m.description,
        folder:          m.folder,
        sortOrder:       m.sortOrder,
        subject_id:      m.subject_id,
        assistant_id:    m.assistant_id,
        isPublished:     m.isPublished,
        isLocked:        m.isLocked,
        attachments:     attachmentRows.map(mapAttachment),
        publishAt:       m.publishAt       ?? null,
        expiresAt:       m.expiresAt       ?? null,
        lockAfter:       m.lockAfter       ?? null,
        notifyOnPublish: m.notifyOnPublish ?? false,
        createdAt:       m.createdAt,
        updatedAt:       m.updatedAt,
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
          title:           dto.title,
          description:     dto.description ?? "",
          folder:          dto.folder ?? "",
          subject_id:      subjectId,
          assistant_id:    assistantId,
          isPublished:     dto.isPublished ?? true,
          publishAt:       dto.publishAt ?? null,
          expiresAt:       dto.expiresAt ?? null,
          lockAfter:       dto.lockAfter ?? null,
          notifyOnPublish: dto.notifyOnPublish ?? false,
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
      if (dto.title           !== undefined) values.title           = dto.title;
      if (dto.description     !== undefined) values.description     = dto.description;
      if (dto.folder          !== undefined) values.folder          = dto.folder;
      if (dto.sortOrder       !== undefined) values.sortOrder       = dto.sortOrder;
      if (dto.isLocked        !== undefined) values.isLocked        = dto.isLocked;
      if (dto.isPublished     !== undefined) values.isPublished     = dto.isPublished;
      if (dto.publishAt       !== undefined) values.publishAt       = dto.publishAt;
      if (dto.expiresAt       !== undefined) values.expiresAt       = dto.expiresAt;
      if (dto.lockAfter       !== undefined) values.lockAfter       = dto.lockAfter;
      if (dto.notifyOnPublish !== undefined) values.notifyOnPublish = dto.notifyOnPublish;

      const [row] = await this.db
        .update(materials)
        .set(values)
        .where(and(eq(materials.id, id), eq(materials.assistant_id, assistantId)))
        .returning();

      if (!row) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToMaterial(row));
    } catch {
      return Err("Greška pri ažuriranju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    if (orderedIds.length === 0) return Ok(undefined);
    try {
      // Ordinals bind as untyped params (Postgres infers `text`), which fails against the integer
      // `sortOrder` column with 42804 — cast so the CASE resolves to integer.
      const caseExpr = sql`CASE ${sql.join(
        orderedIds.map((id, i) => sql`WHEN ${materials.id} = ${id} THEN ${i}::integer`),
        sql` `,
      )} END`;
      await this.db
        .update(materials)
        .set({ sortOrder: caseExpr, updatedAt: new Date() })
        .where(and(inArray(materials.id, orderedIds), eq(materials.assistant_id, assistantId)));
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

  // Access = the assistant is assigned to the material's subject (owner or co-assistant), so
  // co-assistants can edit/delete/schedule shared materials just like the subject owner.
  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db.execute(sql`
        SELECT 1 FROM materials m
        WHERE m.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = m.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = m.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return Ok(rows.rows.length > 0);
    } catch {
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
    }
  }

  async schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>> {
    try {
      const [row] = await this.db
        .update(materials)
        .set({ publishAt, notifyOnPublish, updatedAt: new Date() })
        .where(and(eq(materials.id, id), eq(materials.assistant_id, assistantId)))
        .returning();
      if (!row) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToMaterial(row));
    } catch {
      return Err("Greška pri zakazivanju materijala", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

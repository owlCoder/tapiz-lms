import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { documentFolders, documents, documentShares } from "../../db/schema";
import { DocumentFolder } from "../../../Domain/models/DocumentFolder";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

type FolderRow = typeof documentFolders.$inferSelect;

export class DocumentFolderRepository implements IDocumentFolderRepository {
  constructor(private readonly db: Db) {}

  private map(row: FolderRow): DocumentFolder {
    return Object.assign(new DocumentFolder(), {
      id: row.id,
      subject_id: row.subject_id,
      parent_id: row.parent_id,
      name: row.name,
      assistant_id: row.assistant_id,
      sort_order: row.sort_order,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async findById(id: number): Promise<Result<DocumentFolder | null>> {
    try {
      const [row] = await this.db.select().from(documentFolders).where(eq(documentFolders.id, id));
      return Ok(row ? this.map(row) : null);
    } catch {
      return Err("Greška pri učitavanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(params: {
    name: string; subjectId: number; parentId: number | null; assistantId: number; sortOrder: number;
  }): Promise<Result<DocumentFolder>> {
    try {
      const [row] = await this.db.insert(documentFolders).values({
        name: params.name,
        subject_id: params.subjectId,
        parent_id: params.parentId,
        assistant_id: params.assistantId,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri kreiranju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, fields: Partial<{ name: string; sortOrder: number }>): Promise<Result<DocumentFolder>> {
    try {
      const updates: Partial<typeof documentFolders.$inferInsert> = { updatedAt: new Date() };
      if (fields.name !== undefined) updates.name = fields.name;
      if (fields.sortOrder !== undefined) updates.sort_order = fields.sortOrder;
      const [row] = await this.db.update(documentFolders).set(updates).where(eq(documentFolders.id, id)).returning();
      if (!row) return Err("Folder nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri ažuriranju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async move(id: number, params: { subjectId: number; parentId: number | null; sortOrder: number }): Promise<Result<DocumentFolder>> {
    try {
      const [row] = await this.db.update(documentFolders).set({
        subject_id: params.subjectId,
        parent_id: params.parentId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }).where(eq(documentFolders.id, id)).returning();
      if (!row) return Err("Folder nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri premeštanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteAndDetachDocuments(id: number): Promise<Result<void>> {
    try {
      // Detach contained documents to subject root, then delete the folder.
      // FK is ON DELETE SET NULL, so order does not corrupt data; explicit update keeps intent clear.
      await this.db.update(documents).set({ folder_id: null, updatedAt: new Date() }).where(eq(documents.folder_id, id));
      await this.db.delete(documentFolders).where(eq(documentFolders.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async maxSortOrder(subjectId: number, parentId: number | null): Promise<Result<number>> {
    try {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${documentFolders.sort_order}), 0)` })
        .from(documentFolders)
        .where(and(
          eq(documentFolders.subject_id, subjectId),
          parentId === null ? isNull(documentFolders.parent_id) : eq(documentFolders.parent_id, parentId),
        ));
      return Ok(r?.max ?? 0);
    } catch {
      return Err("Greška pri čitanju redosleda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertFolderShare(folderId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    try {
      await this.db.insert(documentShares)
        .values({ folder_id: folderId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [documentShares.folder_id, documentShares.assistant_id],
          set: { permission, shared_by: sharedBy },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deljenju foldera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeFolderShare(folderId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(documentShares)
        .where(and(eq(documentShares.folder_id, folderId), eq(documentShares.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ukidanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

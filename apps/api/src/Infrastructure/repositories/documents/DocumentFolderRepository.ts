import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { documentFolders, documents, documentShares } from "../../db/schema";
import { DocumentFolder } from "../../../Domain/models/documents/DocumentFolder";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";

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

  findById(id: number): Promise<Result<DocumentFolder | null>> {
    return repoTry("DocumentFolderRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(documentFolders).where(eq(documentFolders.id, id));
      return row ? this.map(row) : null;
    });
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
    } catch (e) {
      getAppLogger().error("[DocumentFolderRepository.create]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  update(id: number, fields: Partial<{ name: string; sortOrder: number }>): Promise<Result<DocumentFolder>> {
    return repoTry("DocumentFolderRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof documentFolders.$inferInsert> = { updatedAt: new Date() };
      if (fields.name !== undefined) updates.name = fields.name;
      if (fields.sortOrder !== undefined) updates.sort_order = fields.sortOrder;
      const [row] = await this.db.update(documentFolders).set(updates).where(eq(documentFolders.id, id)).returning();
      if (!row) return ErrCode(MessageCode.FOLDER_NOT_FOUND);
      return this.map(row);
    });
  }

  move(id: number, params: { subjectId: number; parentId: number | null; sortOrder: number }): Promise<Result<DocumentFolder>> {
    return repoTry("DocumentFolderRepository.move", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.update(documentFolders).set({
        subject_id: params.subjectId,
        parent_id: params.parentId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }).where(eq(documentFolders.id, id)).returning();
      if (!row) return ErrCode(MessageCode.FOLDER_NOT_FOUND);
      return this.map(row);
    });
  }

  deleteAndDetachDocuments(id: number): Promise<Result<void>> {
    return repoTry("DocumentFolderRepository.deleteAndDetachDocuments", MessageCode.INTERNAL_ERROR, async () => {
      // Detach contained documents to subject root, then delete the folder.
      // FK is ON DELETE SET NULL, so order does not corrupt data; explicit update keeps intent clear.
      await this.db.update(documents).set({ folder_id: null, updatedAt: new Date() }).where(eq(documents.folder_id, id));
      await this.db.delete(documentFolders).where(eq(documentFolders.id, id));
      return;
    });
  }

  maxSortOrder(subjectId: number, parentId: number | null): Promise<Result<number>> {
    return repoTry("DocumentFolderRepository.maxSortOrder", MessageCode.INTERNAL_ERROR, async () => {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${documentFolders.sort_order}), 0)` })
        .from(documentFolders)
        .where(and(
          eq(documentFolders.subject_id, subjectId),
          parentId === null ? isNull(documentFolders.parent_id) : eq(documentFolders.parent_id, parentId),
        ));
      return r?.max ?? 0;
    });
  }

  upsertFolderShare(folderId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    return repoTry("DocumentFolderRepository.upsertFolderShare", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(documentShares)
        .values({ folder_id: folderId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [documentShares.folder_id, documentShares.assistant_id],
          set: { permission, shared_by: sharedBy },
        });
      return;
    });
  }

  removeFolderShare(folderId: number, assistantId: number): Promise<Result<void>> {
    return repoTry("DocumentFolderRepository.removeFolderShare", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(documentShares)
        .where(and(eq(documentShares.folder_id, folderId), eq(documentShares.assistant_id, assistantId)));
      return;
    });
  }
}

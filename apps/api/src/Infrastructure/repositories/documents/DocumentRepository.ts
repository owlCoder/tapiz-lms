import { and, eq, isNull, or, lt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { documents, documentFolders, documentShares, assistants } from "../../db/schema";
import { Document } from "../../../Domain/models/Document";
import type { IDocumentRepository, LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { HeaderConfig, FooterConfig } from "../../../Domain/dto/documents/DocumentConfig";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

type DocumentRow = typeof documents.$inferSelect;

export class DocumentRepository implements IDocumentRepository {
  constructor(private readonly db: Db) {}

  private map(row: DocumentRow): Document {
    return Object.assign(new Document(), {
      id: row.id,
      title: row.title,
      subject_id: row.subject_id,
      folder_id: row.folder_id,
      owner_assistant_id: row.owner_assistant_id,
      content: row.content as TiptapDoc,
      header_config: row.header_config as HeaderConfig,
      footer_config: row.footer_config as FooterConfig,
      sort_order: row.sort_order,
      editing_session_id: row.editing_session_id,
      editing_by_assistant_id: row.editing_by_assistant_id,
      editing_expires_at: row.editing_expires_at,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private toLeaseRow(row: DocumentRow): LeaseRow {
    return {
      editingSessionId: row.editing_session_id!,
      editingByAssistantId: row.editing_by_assistant_id!,
      editingExpiresAt: row.editing_expires_at!,
    };
  }

  async findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    try {
      // Shares are scoped to this subject (joined through documents / document_folders) so the work
      // does not grow with the assistant's total share count across other subjects.
      const [folderRows, docRows, folderShareRows, docShareRows] = await Promise.all([
        this.db.select().from(documentFolders).where(eq(documentFolders.subject_id, subjectId)),
        this.db.select().from(documents).where(eq(documents.subject_id, subjectId)),
        this.db
          .select({
            folder_id: documentShares.folder_id,
            permission: documentShares.permission,
            shared_by: documentShares.shared_by,
          })
          .from(documentShares)
          .innerJoin(documentFolders, eq(documentShares.folder_id, documentFolders.id))
          .where(and(eq(documentShares.assistant_id, assistantId), eq(documentFolders.subject_id, subjectId))),
        this.db
          .select({
            document_id: documentShares.document_id,
            permission: documentShares.permission,
            shared_by: documentShares.shared_by,
          })
          .from(documentShares)
          .innerJoin(documents, eq(documentShares.document_id, documents.id))
          .where(and(eq(documentShares.assistant_id, assistantId), eq(documents.subject_id, subjectId))),
      ]);

      const sharedFolder = new Map<number, SharePermission>();
      const sharedDoc = new Map<number, SharePermission>();
      const sharedByFolder = new Map<number, number>();
      const sharedByDoc = new Map<number, number>();
      for (const s of folderShareRows) {
        if (s.folder_id !== null) {
          sharedFolder.set(s.folder_id, s.permission as SharePermission);
          sharedByFolder.set(s.folder_id, s.shared_by);
        }
      }
      for (const s of docShareRows) {
        if (s.document_id !== null) {
          sharedDoc.set(s.document_id, s.permission as SharePermission);
          sharedByDoc.set(s.document_id, s.shared_by);
        }
      }

      const tree: DocumentTreeDto = {
        subjectId,
        mine: { folders: [], documents: [] },
        shared: { folders: [], documents: [] },
      };

      for (const f of folderRows) {
        if (f.assistant_id === assistantId) {
          tree.mine.folders.push({
            id: f.id, name: f.name, parentId: f.parent_id, assistantId: f.assistant_id,
            sortOrder: f.sort_order, permission: "owner", sharedByAssistantId: null,
          });
        } else if (sharedFolder.has(f.id)) {
          tree.shared.folders.push({
            id: f.id, name: f.name, parentId: f.parent_id, assistantId: f.assistant_id,
            sortOrder: f.sort_order,
            permission: sharedFolder.get(f.id) === "edit" ? "edit" : "view",
            sharedByAssistantId: sharedByFolder.get(f.id) ?? null,
          });
        }
      }

      for (const d of docRows) {
        if (d.owner_assistant_id === assistantId) {
          tree.mine.documents.push({
            id: d.id, title: d.title, folderId: d.folder_id, ownerAssistantId: d.owner_assistant_id,
            sortOrder: d.sort_order, permission: "owner", sharedByAssistantId: null, updatedAt: d.updatedAt,
          });
          continue;
        }
        // Effective shared permission = max(direct document share, folder share). EDIT beats VIEW;
        // a direct VIEW must not downgrade an EDIT inherited from the folder.
        const direct = sharedDoc.get(d.id);
        const viaFolder = d.folder_id !== null ? sharedFolder.get(d.folder_id) : undefined;
        const perm: SharePermission | undefined =
          direct === "edit" || viaFolder === "edit" ? "edit"
            : direct === "view" || viaFolder === "view" ? "view"
              : undefined;
        if (perm) {
          // Attribute the share to whichever source actually grants the effective permission.
          const fromDirect = direct === perm;
          tree.shared.documents.push({
            id: d.id, title: d.title, folderId: d.folder_id, ownerAssistantId: d.owner_assistant_id,
            sortOrder: d.sort_order,
            permission: perm,
            sharedByAssistantId: fromDirect ? (sharedByDoc.get(d.id) ?? null)
              : (d.folder_id !== null ? sharedByFolder.get(d.folder_id) ?? null : null),
            updatedAt: d.updatedAt,
          });
        }
      }

      return Ok(tree);
    } catch {
      return Err("Greška pri učitavanju dokumenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Document | null>> {
    try {
      const [row] = await this.db.select().from(documents).where(eq(documents.id, id));
      return Ok(row ? this.map(row) : null);
    } catch {
      return Err("Greška pri učitavanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(params: {
    title: string; subjectId: number; folderId: number | null; ownerAssistantId: number; sortOrder: number;
  }): Promise<Result<Document>> {
    try {
      const [row] = await this.db.insert(documents).values({
        title: params.title,
        subject_id: params.subjectId,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri kreiranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateFields(id: number, fields: Partial<{
    title: string; content: unknown; headerConfig: unknown; footerConfig: unknown;
  }>): Promise<Result<Document>> {
    try {
      const updates: Partial<typeof documents.$inferInsert> = { updatedAt: new Date() };
      if (fields.title !== undefined) updates.title = fields.title;
      if (fields.content !== undefined) updates.content = fields.content as TiptapDoc;
      if (fields.headerConfig !== undefined) updates.header_config = fields.headerConfig as HeaderConfig;
      if (fields.footerConfig !== undefined) updates.footer_config = fields.footerConfig as FooterConfig;
      const [row] = await this.db.update(documents).set(updates).where(eq(documents.id, id)).returning();
      if (!row) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri ažuriranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateWithLease(id: number, sessionId: string, fields: Partial<{
    title: string; content: unknown; headerConfig: unknown; footerConfig: unknown;
  }>): Promise<Result<Document | null>> {
    try {
      const updates: Partial<typeof documents.$inferInsert> = { updatedAt: new Date() };
      if (fields.title !== undefined) updates.title = fields.title;
      if (fields.content !== undefined) updates.content = fields.content as TiptapDoc;
      if (fields.headerConfig !== undefined) updates.header_config = fields.headerConfig as HeaderConfig;
      if (fields.footerConfig !== undefined) updates.footer_config = fields.footerConfig as FooterConfig;
      const [row] = await this.db.update(documents).set(updates).where(and(
        eq(documents.id, id),
        eq(documents.editing_session_id, sessionId),
        sql`${documents.editing_expires_at} > now()`,
      )).returning();
      return Ok(row ? this.map(row) : null);
    } catch {
      return Err("Greška pri ažuriranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(documents).where(eq(documents.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async duplicate(source: Document, params: {
    title: string; ownerAssistantId: number; folderId: number | null; sortOrder: number;
  }): Promise<Result<Document>> {
    try {
      const [row] = await this.db.insert(documents).values({
        title: params.title,
        subject_id: source.subject_id,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        content: source.content,
        header_config: source.header_config,
        footer_config: source.footer_config,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri dupliranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async move(id: number, params: { subjectId: number; folderId: number | null; sortOrder: number }): Promise<Result<Document>> {
    try {
      const [row] = await this.db.update(documents).set({
        subject_id: params.subjectId,
        folder_id: params.folderId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }).where(eq(documents.id, id)).returning();
      if (!row) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri premeštanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async maxSortOrder(subjectId: number, folderId: number | null): Promise<Result<number>> {
    try {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${documents.sort_order}), 0)` })
        .from(documents)
        .where(and(
          eq(documents.subject_id, subjectId),
          folderId === null ? isNull(documents.folder_id) : eq(documents.folder_id, folderId),
        ));
      return Ok(r?.max ?? 0);
    } catch {
      return Err("Greška pri čitanju redosleda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async acquireLease(id: number, assistantId: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>> {
    try {
      // Single atomic conditional UPDATE (no multi-round-trip transaction — Vercel rule).
      // The lease can be taken when it is free, expired, already this session's, or held by THIS
      // SAME assistant. The last case lets a refresh or the owner's other tab reclaim its own stale
      // lease instead of being told "edited on another device" — the holder is the same human, so
      // last-write-wins between their own sessions is acceptable. A *different* assistant must still
      // wait for expiry (their session id and assistant id both differ), preventing cross-user clobber.
      const [row] = await this.db.update(documents).set({
        editing_session_id: sessionId,
        editing_by_assistant_id: assistantId,
        editing_expires_at: sql`now() + (${ttlSeconds} * interval '1 second')`,
      }).where(and(
        eq(documents.id, id),
        or(
          isNull(documents.editing_expires_at),
          lt(documents.editing_expires_at, sql`now()`),
          eq(documents.editing_session_id, sessionId),
          eq(documents.editing_by_assistant_id, assistantId),
        ),
      )).returning();
      return Ok(row ? this.toLeaseRow(row) : null);
    } catch {
      return Err("Greška pri zaključavanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async refreshLease(id: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>> {
    try {
      const [row] = await this.db.update(documents).set({
        editing_expires_at: sql`now() + (${ttlSeconds} * interval '1 second')`,
      }).where(and(
        eq(documents.id, id),
        eq(documents.editing_session_id, sessionId),
        sql`${documents.editing_expires_at} > now()`,
      )).returning();
      return Ok(row ? this.toLeaseRow(row) : null);
    } catch {
      return Err("Greška pri produžavanju zaključavanja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async releaseLeaseBestEffort(id: number, sessionId: string): Promise<Result<void>> {
    try {
      await this.db.update(documents).set({
        editing_session_id: null,
        editing_by_assistant_id: null,
        editing_expires_at: null,
      }).where(and(eq(documents.id, id), eq(documents.editing_session_id, sessionId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri otključavanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findDocumentShare(documentId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    try {
      const [row] = await this.db.select({ permission: documentShares.permission })
        .from(documentShares)
        .where(and(eq(documentShares.document_id, documentId), eq(documentShares.assistant_id, assistantId)));
      return Ok(row ? (row.permission as SharePermission) : null);
    } catch {
      return Err("Greška pri proveri deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findFolderShareForDocument(folderId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    try {
      const [row] = await this.db.select({ permission: documentShares.permission })
        .from(documentShares)
        .where(and(eq(documentShares.folder_id, folderId), eq(documentShares.assistant_id, assistantId)));
      return Ok(row ? (row.permission as SharePermission) : null);
    } catch {
      return Err("Greška pri proveri deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listDocumentShares(documentId: number): Promise<Result<DocumentShareListItem[]>> {
    try {
      const rows = await this.db
        .select({
          assistantId: assistants.id,
          firstName:   assistants.firstName,
          lastName:    assistants.lastName,
          email:       assistants.email,
          permission:  documentShares.permission,
        })
        .from(documentShares)
        .innerJoin(assistants, eq(assistants.id, documentShares.assistant_id))
        .where(eq(documentShares.document_id, documentId));
      return Ok(rows.map((r) => ({ ...r, permission: r.permission as SharePermission })));
    } catch {
      return Err("Greška pri učitavanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertDocumentShare(documentId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    try {
      await this.db.insert(documentShares)
        .values({ document_id: documentId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onConflictDoUpdate({
          target: [documentShares.document_id, documentShares.assistant_id],
          set: { permission, shared_by: sharedBy },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri deljenju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeDocumentShare(documentId: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(documentShares)
        .where(and(eq(documentShares.document_id, documentId), eq(documentShares.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ukidanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countUnseenShares(assistantId: number): Promise<Result<number>> {
    try {
      const [r] = await this.db.select({ count: sql<number>`COUNT(*)::int` })
        .from(documentShares)
        .where(and(
          eq(documentShares.assistant_id, assistantId),
          sql`${documentShares.createdAt} > COALESCE(
            (SELECT last_shared_seen_at FROM assistants WHERE id = ${assistantId}),
            'epoch'::timestamptz
          )`,
        ));
      return Ok(r?.count ?? 0);
    } catch {
      return Err("Greška pri brojanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markSharesSeen(assistantId: number): Promise<Result<void>> {
    try {
      await this.db.execute(sql`UPDATE assistants SET last_shared_seen_at = now() WHERE id = ${assistantId}`);
      return Ok(undefined);
    } catch {
      return Err("Greška pri obeležavanju deljenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

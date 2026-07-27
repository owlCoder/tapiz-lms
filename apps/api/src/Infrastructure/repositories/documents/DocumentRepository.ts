import { and, eq, isNull, or, lt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { documents, documentFolders, documentShares, assistants } from "../../db/schema";
import type { Document } from "../../../Domain/models/Document";
import type { IDocumentRepository, LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import {
  buildDocumentTree,
  buildDocumentUpdates,
  mapDocumentRow,
  toLeaseRow,
} from "./documentRepositoryHelpers";

export class DocumentRepository implements IDocumentRepository {
  constructor(private readonly db: Db) {}

  async findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    try {
      const [folderRows, docRows, folderShareRows, docShareRows] = await Promise.all([
        this.db.select().from(documentFolders).where(eq(documentFolders.subject_id, subjectId)),
        // Tree view only needs these 6 columns (see buildDocumentTree's docRows param) — the
        // jsonb content/header/footer/page config columns are large and unused here; loading
        // them for every document in the subject just to discard them is wasted I/O.
        this.db.select({
          id: documents.id,
          title: documents.title,
          folder_id: documents.folder_id,
          owner_assistant_id: documents.owner_assistant_id,
          sort_order: documents.sort_order,
          /*
           * Who currently holds the edit lease, or NULL when there is none. Expiry is applied HERE
           * rather than shipped to the client: a lease is a wall-clock fact the database already
           * owns, and comparing `editing_expires_at` in the browser would let a stale or skewed
           * device clock render a long-dead lease as "being edited right now".
           */
          editing_by_assistant_id: sql<number | null>`CASE WHEN ${documents.editing_expires_at} > now() THEN ${documents.editing_by_assistant_id} END`,
          updatedAt: documents.updatedAt,
        }).from(documents).where(eq(documents.subject_id, subjectId)),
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
      return Ok(buildDocumentTree(subjectId, assistantId, folderRows, docRows, folderShareRows, docShareRows));
    } catch {
      return Err("Greška pri učitavanju dokumenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Document | null>> {
    try {
      const [row] = await this.db.select().from(documents).where(eq(documents.id, id));
      return Ok(row ? mapDocumentRow(row) : null);
    } catch {
      return Err("Greška pri učitavanju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(params: {
    title: string; subjectId: number; folderId: number | null; ownerAssistantId: number; sortOrder: number;
    /** Starter body (e.g. from a template). Omitted leaves the column default empty document. */
    content?: unknown;
  }): Promise<Result<Document>> {
    try {
      const [row] = await this.db.insert(documents).values({
        title: params.title,
        subject_id: params.subjectId,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        sort_order: params.sortOrder,
        ...(params.content !== undefined ? { content: params.content } : {}),
      }).returning();
      return Ok(mapDocumentRow(row));
    } catch {
      return Err("Greška pri kreiranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateFields(id: number, fields: Partial<{
    title: string; content: unknown; headerConfig: unknown; footerConfig: unknown; pageConfig: unknown;
  }>): Promise<Result<Document>> {
    try {
      const updates = buildDocumentUpdates(fields);
      const [row] = await this.db.update(documents).set(updates).where(eq(documents.id, id)).returning();
      if (!row) return ErrCode(MessageCode.DOCUMENT_NOT_FOUND);
      return Ok(mapDocumentRow(row));
    } catch {
      return Err("Greška pri ažuriranju dokumenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateWithLease(id: number, sessionId: string, fields: Partial<{
    title: string; content: unknown; headerConfig: unknown; footerConfig: unknown; pageConfig: unknown;
  }>): Promise<Result<Document | null>> {
    try {
      const updates = buildDocumentUpdates(fields);
      const [row] = await this.db.update(documents).set(updates).where(and(
        eq(documents.id, id),
        eq(documents.editing_session_id, sessionId),
        sql`${documents.editing_expires_at} > now()`,
      )).returning();
      return Ok(row ? mapDocumentRow(row) : null);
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
        page_config: source.page_config,
        sort_order: params.sortOrder,
      }).returning();
      return Ok(mapDocumentRow(row));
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
      if (!row) return ErrCode(MessageCode.DOCUMENT_NOT_FOUND);
      return Ok(mapDocumentRow(row));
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
      return Ok(row ? toLeaseRow(row) : null);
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
      return Ok(row ? toLeaseRow(row) : null);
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

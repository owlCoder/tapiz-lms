import { and, asc, eq, inArray, isNull, or, lt, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { documents, documentFolders, documentShares, assistants } from "../../db/schema";
import type { Document } from "../../../Domain/models/documents/Document";
import type { IDocumentRepository, LeaseRow } from "../../../Domain/repositories/document/IDocumentRepository";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type { SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import type { DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";
import type { StoredDocumentContent } from "../../../Domain/ports/IDocumentContentStore";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import {
  buildDocumentTree, buildDocumentUpdates, mapDocumentRow, toLeaseRow
} from "./documentRepositoryHelpers";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class DocumentRepository implements IDocumentRepository {
  constructor(private readonly db: Db) {}

  findTreeBySubject(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    return repoTry("DocumentRepository.findTreeBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const [folderRows, docRows, folderShareRows, docShareRows] = await Promise.all([
        this.db.select().from(documentFolders).where(eq(documentFolders.subject_id, subjectId))
          .orderBy(asc(documentFolders.sort_order), asc(documentFolders.id)),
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
        }).from(documents).where(eq(documents.subject_id, subjectId))
          .orderBy(asc(documents.sort_order), asc(documents.id)),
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
      return buildDocumentTree(subjectId, assistantId, folderRows, docRows, folderShareRows, docShareRows);
    });
  }

  findById(id: number): Promise<Result<Document | null>> {
    return repoTry("DocumentRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(documents).where(eq(documents.id, id));
      return row ? mapDocumentRow(row) : null;
    });
  }

  async create(params: {
    title: string; subjectId: number; folderId: number | null; ownerAssistantId: number; sortOrder: number;
    /** Starter body (e.g. from a template). Omitted leaves the column default empty document. */
    content?: unknown;
  }): Promise<Result<Document>> {
    try {
      const row = await insertAndReturn(this.db, documents, {
        title: params.title,
        subject_id: params.subjectId,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        sort_order: params.sortOrder,
        ...(params.content !== undefined ? { content: params.content } : {}),
      });
      return Ok(mapDocumentRow(row));
    } catch (e) {
      getAppLogger().error("[DocumentRepository.create]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async updateFields(id: number, fields: Partial<{
    title: string; content: unknown; headerConfig: unknown; footerConfig: unknown; pageConfig: unknown;
  }>): Promise<Result<Document>> {
    try {
      const updates = buildDocumentUpdates(fields);
      const [row] = await updateAndReturn(this.db, documents, updates as never, eq(documents.id, id));
      if (!row) return ErrCode(MessageCode.DOCUMENT_NOT_FOUND);
      return Ok(mapDocumentRow(row));
    } catch (e) {
      getAppLogger().error("[DocumentRepository.updateFields]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async updateContent(id: number, params: {
    expectedVersion: number;
    sessionId: string | null;
    content: TiptapDoc;
    pointer: StoredDocumentContent | null;
    fields?: Partial<{ title: string; headerConfig: unknown; footerConfig: unknown; pageConfig: unknown }>;
  }): Promise<Result<Document | null>> {
    try {
      const updates = {
        ...buildDocumentUpdates({ ...params.fields, content: params.content }),
        content_file_id: params.pointer?.fileId ?? null,
        content_scope: params.pointer?.scope ?? null,
        content_bytes: params.pointer?.bytes ?? null,
        content_version: params.expectedVersion + 1,
      };
      const leaseGuard = params.sessionId === null ? [] : [
        eq(documents.editing_session_id, params.sessionId),
        sql`${documents.editing_expires_at} > CURRENT_TIMESTAMP(6)`,
      ];
      const [row] = await updateAndReturn(this.db, documents, updates as never, and(
        eq(documents.id, id),
        eq(documents.content_version, params.expectedVersion),
        ...leaseGuard,
      )!);
      return Ok(row ? mapDocumentRow(row) : null);
    } catch (e) {
      getAppLogger().error("[DocumentRepository.updateContent]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("DocumentRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(documents).where(eq(documents.id, id));
      return;
    });
  }

  async duplicate(source: Document, params: {
    title: string; ownerAssistantId: number; folderId: number | null; sortOrder: number; content: TiptapDoc;
  }): Promise<Result<Document>> {
    try {
      const row = await insertAndReturn(this.db, documents, {
        title: params.title,
        subject_id: source.subject_id,
        folder_id: params.folderId,
        owner_assistant_id: params.ownerAssistantId,
        content: params.content,
        header_config: source.header_config,
        footer_config: source.footer_config,
        page_config: source.page_config,
        sort_order: params.sortOrder,
      });
      return Ok(mapDocumentRow(row));
    } catch (e) {
      getAppLogger().error("[DocumentRepository.duplicate]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  findReferencedContentFileIds(fileIds: string[]): Promise<Result<string[]>> {
    return repoTry("DocumentRepository.findReferencedContentFileIds", MessageCode.INTERNAL_ERROR, async () => {
      if (fileIds.length === 0) return [];
      const rows = await this.db.select({ fileId: documents.content_file_id })
        .from(documents)
        .where(inArray(documents.content_file_id, fileIds));
      return rows.map((r) => r.fileId).filter((id): id is string => id !== null);
    });
  }

  move(id: number, params: { subjectId: number; folderId: number | null; sortOrder: number }): Promise<Result<Document>> {
    return repoTry("DocumentRepository.move", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, documents, {
        subject_id: params.subjectId,
        folder_id: params.folderId,
        sort_order: params.sortOrder,
        updatedAt: new Date(),
      }, eq(documents.id, id));
      if (!row) return ErrCode(MessageCode.DOCUMENT_NOT_FOUND);
      return mapDocumentRow(row);
    });
  }

  maxSortOrder(subjectId: number, folderId: number | null): Promise<Result<number>> {
    return repoTry("DocumentRepository.maxSortOrder", MessageCode.INTERNAL_ERROR, async () => {
      const [r] = await this.db
        .select({ max: sql<number>`COALESCE(MAX(${documents.sort_order}), 0)` })
        .from(documents)
        .where(and(
          eq(documents.subject_id, subjectId),
          folderId === null ? isNull(documents.folder_id) : eq(documents.folder_id, folderId),
        ));
      return r?.max ?? 0;
    });
  }

  acquireLease(id: number, assistantId: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>> {
    return repoTry("DocumentRepository.acquireLease", MessageCode.INTERNAL_ERROR, async () => {
      // Single atomic conditional UPDATE (no multi-round-trip transaction — Vercel rule).
      // The lease can be taken when it is free, expired, already this session's, or held by THIS
      // SAME assistant. The last case lets a refresh or the owner's other tab reclaim its own stale
      // lease instead of being told "edited on another device" — the holder is the same human, so
      // last-write-wins between their own sessions is acceptable. A *different* assistant must still
      // wait for expiry (their session id and assistant id both differ), preventing cross-user clobber.
      const [row] = await updateAndReturn(this.db, documents, {
        editing_session_id: sessionId,
        editing_by_assistant_id: assistantId,
        editing_expires_at: sql`DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL ${ttlSeconds} SECOND)`,
      }, and(
        eq(documents.id, id),
        or(
          isNull(documents.editing_expires_at),
          lt(documents.editing_expires_at, sql`CURRENT_TIMESTAMP(6)`),
          eq(documents.editing_session_id, sessionId),
          eq(documents.editing_by_assistant_id, assistantId),
        ),
      )!);
      return row ? toLeaseRow(row) : null;
    });
  }

  refreshLease(id: number, sessionId: string, ttlSeconds: number): Promise<Result<LeaseRow | null>> {
    return repoTry("DocumentRepository.refreshLease", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, documents, {
        editing_expires_at: sql`DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL ${ttlSeconds} SECOND)`,
      }, and(
        eq(documents.id, id),
        eq(documents.editing_session_id, sessionId),
        sql`${documents.editing_expires_at} > CURRENT_TIMESTAMP(6)`,
      )!);
      return row ? toLeaseRow(row) : null;
    });
  }

  releaseLeaseBestEffort(id: number, sessionId: string): Promise<Result<void>> {
    return repoTry("DocumentRepository.releaseLeaseBestEffort", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(documents).set({
        editing_session_id: null,
        editing_by_assistant_id: null,
        editing_expires_at: null,
      }).where(and(eq(documents.id, id), eq(documents.editing_session_id, sessionId)));
      return;
    });
  }

  findDocumentShare(documentId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    return repoTry("DocumentRepository.findDocumentShare", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ permission: documentShares.permission })
        .from(documentShares)
        .where(and(eq(documentShares.document_id, documentId), eq(documentShares.assistant_id, assistantId)));
      return row ? (row.permission as SharePermission) : null;
    });
  }

  findFolderShareForDocument(folderId: number, assistantId: number): Promise<Result<SharePermission | null>> {
    return repoTry("DocumentRepository.findFolderShareForDocument", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ permission: documentShares.permission })
        .from(documentShares)
        .where(and(eq(documentShares.folder_id, folderId), eq(documentShares.assistant_id, assistantId)));
      return row ? (row.permission as SharePermission) : null;
    });
  }

  listDocumentShares(documentId: number): Promise<Result<DocumentShareListItem[]>> {
    return repoTry("DocumentRepository.listDocumentShares", MessageCode.INTERNAL_ERROR, async () => {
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
      return rows.map((r) => ({ ...r, permission: r.permission as SharePermission }));
    });
  }

  upsertDocumentShare(documentId: number, assistantId: number, permission: SharePermission, sharedBy: number): Promise<Result<void>> {
    return repoTry("DocumentRepository.upsertDocumentShare", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(documentShares)
        .values({ document_id: documentId, assistant_id: assistantId, permission, shared_by: sharedBy })
        .onDuplicateKeyUpdate({ set: { permission, shared_by: sharedBy } });
      return;
    });
  }

  removeDocumentShare(documentId: number, assistantId: number): Promise<Result<void>> {
    return repoTry("DocumentRepository.removeDocumentShare", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(documentShares)
        .where(and(eq(documentShares.document_id, documentId), eq(documentShares.assistant_id, assistantId)));
      return;
    });
  }
}

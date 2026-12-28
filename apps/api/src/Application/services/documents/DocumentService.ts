import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type {
  CreateDocumentDto, UpdateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, DocumentDto,
} from "../../../Domain/dto/documents/DocumentDto";
import type {
  AcquireDocumentLeaseDto, RefreshDocumentLeaseDto, ReleaseDocumentLeaseDto, DocumentLeaseDto,
} from "../../../Domain/dto/documents/DocumentLeaseDto";
import type { ShareDocumentDto, DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { sanitizeTiptapDoc } from "./tiptapSanitizer";
import { DocumentAccessPolicy } from "./documentAccessPolicy";
import { toDocumentDto, toDocumentLeaseDto } from "./documentMappers";
import { type DocumentContentGateway, currentPointer } from "./DocumentContentGateway";
import type { Document } from "../../../Domain/models/documents/Document";
import type { TiptapDoc } from "../../../Domain/dto/documents/TiptapContent";

const LEASE_TTL_SECONDS = 120;
const SORT_GAP = 100;

export class DocumentService implements IDocumentService {
  private readonly accessPolicy: DocumentAccessPolicy;

  constructor(
    private readonly repo: IDocumentRepository,
    folderRepo: IDocumentFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly content: DocumentContentGateway,
  ) {
    this.accessPolicy = new DocumentAccessPolicy(repo, folderRepo, subjectAssistantRepo);
  }

  async getTree(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    return this.repo.findTreeBySubject(subjectId, assistantId);
  }

  async getById(id: number, assistantId: number): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId);
    if (isErr(found)) return found as Result<DocumentDto>;
    return this.withContent(found.value.document, found.value.permission);
  }

  /**
   * Owner/edit only — embedding an image is a content edit, so a viewer (or someone holding just
   * the implicit `subject` grant) cannot upload one. No lock check: documents have no owner lock,
   * unlike decks.
   */
  async authorizeImageUpload(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId, true);
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    return Ok({ subjectId: found.value.document.subject_id });
  }

  /** View-or-better, matching `getById`: whoever may read the document may render its images. */
  async authorizeImageRead(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId);
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    return Ok({ subjectId: found.value.document.subject_id });
  }

  async create(assistantId: number, dto: CreateDocumentDto): Promise<Result<DocumentDto>> {
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;

    const folderId = dto.folderId ?? null;
    const folderOk = await this.accessPolicy.validateTargetFolder(folderId, dto.subjectId, assistantId);
    if (isErr(folderOk)) return folderOk;
    const max = await this.repo.maxSortOrder(dto.subjectId, folderId);
    if (isErr(max)) return max;
    const starter = dto.content !== undefined ? sanitizeTiptapDoc(dto.content) : undefined;
    const created = await this.repo.create({
      title: dto.title,
      subjectId: dto.subjectId,
      folderId,
      ownerAssistantId: assistantId,
      sortOrder: max.value + SORT_GAP,
      /*
       * Starter content (a template body) is set at creation, not by a follow-up update: content
       * writes require a held edit lease, and a document nobody has opened yet has none. Sanitized
       * on the same path as every other content write, so a template cannot smuggle in markup.
       */
      content: starter,
    });
    if (isErr(created)) return created;
    if (starter === undefined) return Ok(toDocumentDto(created.value, "owner", created.value.content));
    const stored = await this.externalize(created.value, starter, assistantId);
    return Ok(toDocumentDto(stored, "owner", starter));
  }

  /**
   * Everything the archive builder needs, in one authorized read: view-or-better, matching
   * `getById`. Whoever may open a document may take a copy of it.
   */
  async loadForExport(id: number, assistantId: number): Promise<Result<{
    title: string;
    subjectId: number;
    content: unknown;
    headerConfig: unknown;
    footerConfig: unknown;
    pageConfig: unknown;
  }>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId);
    if (isErr(found)) return found as Result<never>;
    const doc = found.value.document;
    const body = await this.content.read(doc);
    if (isErr(body)) return body as Result<never>;
    return Ok({
      title: doc.title,
      subjectId: doc.subject_id,
      content: body.value,
      headerConfig: doc.header_config,
      footerConfig: doc.footer_config,
      pageConfig: doc.page_config,
    });
  }

  /**
   * Checks that the caller may create a document in this subject/folder, without writing anything.
   *
   * Exists so an import can authorize its destination BEFORE unzipping: parsing an archive uploads
   * its images into the subject's storage scope, which must not happen for a subject the caller
   * has no access to.
   */
  async authorizeImport(
    assistantId: number,
    subjectId: number,
    folderId: number | null,
  ): Promise<Result<void>> {
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, subjectId);
    if (isErr(access)) return access as Result<void>;
    const folderOk = await this.accessPolicy.validateTargetFolder(folderId, subjectId, assistantId);
    if (isErr(folderOk)) return folderOk as Result<void>;
    return Ok(undefined);
  }

  /**
   * Creates a document from an imported archive payload.
   *
   * Always a NEW document, never an overwrite: an import is an untrusted file, and letting one
   * replace existing content would make a mis-click destructive. Content goes through the same
   * `create` path (and therefore the same sanitizer) as a template, then the header/footer/page
   * config is applied with `updateFields`, which needs no edit lease because nobody can hold one on
   * a document that did not exist a moment ago.
   */
  async createFromImport(assistantId: number, params: {
    title: string;
    subjectId: number;
    folderId?: number | null;
    content: unknown;
    headerConfig?: unknown;
    footerConfig?: unknown;
    pageConfig?: unknown;
  }): Promise<Result<DocumentDto>> {
    const created = await this.create(assistantId, {
      title: params.title,
      subjectId: params.subjectId,
      folderId: params.folderId ?? null,
      content: params.content,
    });
    if (isErr(created)) return created;

    const hasConfig = params.headerConfig !== undefined
      || params.footerConfig !== undefined
      || params.pageConfig !== undefined;
    if (!hasConfig) return created;

    const updated = await this.repo.updateFields(created.value.id, {
      headerConfig: params.headerConfig,
      footerConfig: params.footerConfig,
      pageConfig: params.pageConfig,
    });
    // The document already exists and is usable; losing only its header/footer styling is not worth
    // failing the whole import over.
    if (isErr(updated)) return created;
    return Ok(toDocumentDto(updated.value, "owner", created.value.content));
  }

  async update(id: number, assistantId: number, dto: UpdateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId, true);
    if (isErr(found)) return found as Result<DocumentDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    const changeable = await this.content.assertChangeable(found.value.document);
    if (isErr(changeable)) return changeable as Result<DocumentDto>;

    const fields = {
      title: dto.title,
      headerConfig: dto.headerConfig,
      footerConfig: dto.footerConfig,
      pageConfig: dto.pageConfig,
    };

    // Metadata-only updates (title/header/footer) pass through without a held editor session.
    if (dto.content === undefined) {
      const updated = await this.repo.updateFields(id, fields);
      if (isErr(updated)) return updated;
      return this.withContent(updated.value, found.value.permission);
    }

    // Body writes need the edit lease AND the version the editor started from: the lease stops two
    // editors at once, the version stops a session that re-took an expired lease from overwriting
    // what someone else saved in between.
    if (!dto.editingSessionId) return ErrCode(MessageCode.EDIT_SESSION_MISSING);
    const doc = found.value.document;
    if (dto.baseContentVersion === undefined) return ErrCode(MessageCode.VALIDATION_ERROR, { field: "baseContentVersion" });
    if (dto.baseContentVersion !== doc.content_version) return ErrCode(MessageCode.DOCUMENT_CONTENT_CONFLICT);

    const body = sanitizeTiptapDoc(dto.content);
    const prepared = await this.content.prepare(doc, doc.content_version + 1, body, `assistant:${assistantId}`);
    const updated = await this.repo.updateContent(id, {
      expectedVersion: doc.content_version,
      sessionId: dto.editingSessionId,
      content: prepared.inline,
      pointer: prepared.pointer,
      fields,
    });
    if (isErr(updated) || !updated.value) {
      await this.content.discard(prepared.pointer);
      if (isErr(updated)) return updated;
      return ErrCode(await this.rejectedWriteReason(id, doc.content_version));
    }
    await this.discardReplaced(doc, updated.value);
    return Ok(toDocumentDto(updated.value, found.value.permission, body));
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    const changeable = await this.content.assertChangeable(owned.value);
    if (isErr(changeable)) return changeable;
    const deleted = await this.repo.delete(id);
    if (isErr(deleted)) return deleted;
    await this.content.discard(currentPointer(owned.value));
    return deleted;
  }

  async duplicate(id: number, assistantId: number, dto: DuplicateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId);
    if (isErr(found)) return found as Result<DocumentDto>;

    // Owner keeps the copy in place; a share-EDIT user gets a copy in the subject root as new owner.
    const source = found.value.document;
    const folderId = found.value.permission === "owner" ? source.folder_id : null;
    const body = await this.content.read(source);
    if (isErr(body)) return body as Result<DocumentDto>;
    const max = await this.repo.maxSortOrder(source.subject_id, folderId);
    if (isErr(max)) return max;
    const copy = await this.repo.duplicate(source, {
      title: dto.title ?? `${source.title} (kopija)`,
      ownerAssistantId: assistantId,
      folderId,
      sortOrder: max.value + SORT_GAP,
      content: body.value,
    });
    if (isErr(copy)) return copy;
    const stored = await this.externalize(copy.value, body.value, assistantId);
    return Ok(toDocumentDto(stored, "owner", body.value));
  }

  async move(id: number, assistantId: number, dto: MoveDocumentDto): Promise<Result<DocumentDto>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;
    const changeable = await this.content.assertChangeable(owned.value);
    if (isErr(changeable)) return changeable as Result<DocumentDto>;

    const folderId = dto.folderId ?? null;
    const folderOk = await this.accessPolicy.validateTargetFolder(folderId, dto.subjectId, assistantId);
    if (isErr(folderOk)) return folderOk;
    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const max = await this.repo.maxSortOrder(dto.subjectId, folderId);
      if (isErr(max)) return max;
      sortOrder = max.value + SORT_GAP;
    }
    const moved = await this.repo.move(id, { subjectId: dto.subjectId, folderId, sortOrder });
    if (isErr(moved)) return moved;
    // The body object keeps the scope it was written under (`content_scope`), so a move needs no copy.
    return this.withContent(moved.value, "owner");
  }

  async acquireLease(id: number, assistantId: number, dto: AcquireDocumentLeaseDto): Promise<Result<DocumentLeaseDto>> {
    const found = await this.accessPolicy.loadDocumentWithPermission(id, assistantId, true);
    if (isErr(found)) return found as Result<DocumentLeaseDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    const lease = await this.repo.acquireLease(id, assistantId, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.DOCUMENT_BEING_EDITED);
    return Ok(toDocumentLeaseDto(lease.value));
  }

  async refreshLease(id: number, _assistantId: number, dto: RefreshDocumentLeaseDto): Promise<Result<DocumentLeaseDto>> {
    const lease = await this.repo.refreshLease(id, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.LEASE_EXPIRED);
    return Ok(toDocumentLeaseDto(lease.value));
  }

  async releaseLease(id: number, _assistantId: number, dto: ReleaseDocumentLeaseDto): Promise<Result<void>> {
    // Best-effort: only clears the lease if this session still holds it.
    return this.repo.releaseLeaseBestEffort(id, dto.sessionId);
  }

  async getShares(documentId: number, requesterId: number): Promise<Result<DocumentShareListItem[]>> {
    const doc = await this.accessPolicy.loadOwned(documentId, requesterId);
    if (isErr(doc))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.repo.listDocumentShares(documentId);
  }

  async share(documentId: number, ownerId: number, dto: ShareDocumentDto): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(documentId, ownerId);
    if (isErr(owned)) return owned;
    if (dto.assistantId === ownerId) {
      return ErrCode(MessageCode.CANNOT_SHARE_WITH_SELF);
    }
    const member = await this.accessPolicy.ensureSubjectMember(dto.assistantId, owned.value.subject_id);
    if (isErr(member)) return member;
    return this.repo.upsertDocumentShare(documentId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(documentId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(documentId, ownerId);
    if (isErr(owned)) return owned;
    return this.repo.removeDocumentShare(documentId, targetAssistantId);
  }
  private async withContent(doc: Document, permission: DocumentDto["permission"]): Promise<Result<DocumentDto>> {
    const body = await this.content.read(doc);
    if (isErr(body)) return body as Result<DocumentDto>;
    return Ok(toDocumentDto(doc, permission, body.value));
  }

  /**
   * Moves a freshly created body (template start, duplicate) out of the row into storage. Best
   * effort: the insert already persisted it inline, so any failure here just leaves it there.
   */
  private async externalize(doc: Document, body: TiptapDoc, assistantId: number): Promise<Document> {
    const prepared = await this.content.prepare(doc, doc.content_version + 1, body, `assistant:${assistantId}`);
    if (!prepared.pointer) return doc;
    const updated = await this.repo.updateContent(doc.id, {
      expectedVersion: doc.content_version,
      sessionId: null,
      content: prepared.inline,
      pointer: prepared.pointer,
    });
    if (isErr(updated) || !updated.value) {
      await this.content.discard(prepared.pointer);
      return doc;
    }
    return updated.value;
  }

  private async discardReplaced(before: Document, after: Document): Promise<void> {
    const old = currentPointer(before);
    if (old && old.fileId !== after.content_file_id) await this.content.discard(old);
  }

  /** Why a guarded body write matched no row: someone saved first, or the lease is gone. */
  private async rejectedWriteReason(id: number, expectedVersion: number): Promise<MessageCode> {
    const current = await this.repo.findById(id);
    if (!isErr(current) && current.value && current.value.content_version !== expectedVersion) {
      return MessageCode.DOCUMENT_CONTENT_CONFLICT;
    }
    return MessageCode.LEASE_EXPIRED;
  }
}

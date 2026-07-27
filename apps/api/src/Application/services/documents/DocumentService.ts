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
import type { ShareDocumentDto, SharedUnseenCountDto, DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { sanitizeTiptapDoc } from "./tiptapSanitizer";
import { DocumentAccessPolicy } from "./documentAccessPolicy";
import { toDocumentDto, toDocumentLeaseDto } from "./documentMappers";

const LEASE_TTL_SECONDS = 120;
const SORT_GAP = 100;

export class DocumentService implements IDocumentService {
  private readonly accessPolicy: DocumentAccessPolicy;

  constructor(
    private readonly repo: IDocumentRepository,
    folderRepo: IDocumentFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {
    this.accessPolicy = new DocumentAccessPolicy(repo, folderRepo, subjectAssistantRepo);
  }

  async getTree(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    return this.repo.findTreeBySubject(subjectId, assistantId);
  }

  async getById(id: number, assistantId: number): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovom dokumentu");
    if (isErr(found)) return found as Result<DocumentDto>;
    return Ok(toDocumentDto(found.value.document, found.value.permission));
  }

  /**
   * Owner/edit only — embedding an image is a content edit, so a viewer (or someone holding just
   * the implicit `subject` grant) cannot upload one. No lock check: documents have no owner lock,
   * unlike decks.
   */
  async authorizeImageUpload(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za izmenu");
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    return Ok({ subjectId: found.value.document.subject_id });
  }

  /** View-or-better, matching `getById`: whoever may read the document may render its images. */
  async authorizeImageRead(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovom dokumentu");
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    return Ok({ subjectId: found.value.document.subject_id });
  }

  async create(assistantId: number, dto: CreateDocumentDto): Promise<Result<DocumentDto>> {
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, dto.subjectId, "Nemate pristup ovom predmetu");
    if (isErr(access)) return access;

    const folderId = dto.folderId ?? null;
    const folderOk = await this.accessPolicy.validateTargetFolder(folderId, dto.subjectId, assistantId);
    if (isErr(folderOk)) return folderOk;
    const max = await this.repo.maxSortOrder(dto.subjectId, folderId);
    if (isErr(max)) return max;
    const created = await this.repo.create({
      title: dto.title,
      subjectId: dto.subjectId,
      folderId,
      ownerAssistantId: assistantId,
      sortOrder: max.value + SORT_GAP,
    });
    if (isErr(created)) return created;
    return Ok(toDocumentDto(created.value, "owner"));
  }

  async update(id: number, assistantId: number, dto: UpdateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za izmenu");
    if (isErr(found)) return found as Result<DocumentDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }

    const fields = {
      title: dto.title,
      content: dto.content !== undefined ? sanitizeTiptapDoc(dto.content) : undefined,
      headerConfig: dto.headerConfig,
      footerConfig: dto.footerConfig,
      pageConfig: dto.pageConfig,
    };

    // Rich document content changes require a valid edit lease (race protection). Metadata-only
    // updates such as title/header/footer may pass through without a held editor session.
    const touchesLeasedContent = dto.content !== undefined;
    if (touchesLeasedContent) {
      if (!dto.editingSessionId) {
        return ErrCode(MessageCode.EDIT_SESSION_MISSING);
      }
      const updated = await this.repo.updateWithLease(id, dto.editingSessionId, fields);
      if (isErr(updated)) return updated;
      if (!updated.value) return ErrCode(MessageCode.LEASE_EXPIRED);
      return Ok(toDocumentDto(updated.value, found.value.permission));
    }

    const updated = await this.repo.updateFields(id, fields);
    if (isErr(updated)) return updated;
    return Ok(toDocumentDto(updated.value, found.value.permission));
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.delete(id);
  }

  async duplicate(id: number, assistantId: number, dto: DuplicateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovom dokumentu");
    if (isErr(found)) return found as Result<DocumentDto>;

    // Owner keeps the copy in place; a share-EDIT user gets a copy in the subject root as new owner.
    const source = found.value.document;
    const folderId = found.value.permission === "owner" ? source.folder_id : null;
    const max = await this.repo.maxSortOrder(source.subject_id, folderId);
    if (isErr(max)) return max;
    const copy = await this.repo.duplicate(source, {
      title: dto.title ?? `${source.title} (kopija)`,
      ownerAssistantId: assistantId,
      folderId,
      sortOrder: max.value + SORT_GAP,
    });
    if (isErr(copy)) return copy;
    return Ok(toDocumentDto(copy.value, "owner"));
  }

  async move(id: number, assistantId: number, dto: MoveDocumentDto): Promise<Result<DocumentDto>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, dto.subjectId, "Nemate pristup ciljnom predmetu");
    if (isErr(access)) return access;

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
    return Ok(toDocumentDto(moved.value, "owner"));
  }

  async acquireLease(id: number, assistantId: number, dto: AcquireDocumentLeaseDto): Promise<Result<DocumentLeaseDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za uređivanje");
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

  async countUnseenShares(assistantId: number): Promise<Result<SharedUnseenCountDto>> {
    const count = await this.repo.countUnseenShares(assistantId);
    if (isErr(count)) return count;
    return Ok({ count: count.value });
  }

  async markSharesSeen(assistantId: number): Promise<Result<void>> {
    return this.repo.markSharesSeen(assistantId);
  }
}

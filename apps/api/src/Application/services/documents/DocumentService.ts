import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Document } from "../../../Domain/models/Document";
import type { DocumentTreeDto } from "../../../Domain/dto/documents/DocumentTreeDto";
import type {
  CreateDocumentDto, UpdateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, DocumentDto,
} from "../../../Domain/dto/documents/DocumentDto";
import type {
  AcquireDocumentLeaseDto, RefreshDocumentLeaseDto, ReleaseDocumentLeaseDto, DocumentLeaseDto,
} from "../../../Domain/dto/documents/DocumentLeaseDto";
import type { ShareDocumentDto, SharedUnseenCountDto, DocumentShareListItem } from "../../../Domain/dto/documents/DocumentShareDto";
import type { DocumentPermission, SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import { Ok, Err, isErr, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { sanitizeTiptapDoc } from "./tiptapSanitizer";

const LEASE_TTL_SECONDS = 120;
const SORT_GAP = 100;

export class DocumentService implements IDocumentService {
  constructor(
    private readonly repo: IDocumentRepository,
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  /**
   * Validates a target folder for a create/move: it must exist, belong to the given subject, and be
   * owned by the acting assistant. Prevents placing a document into another owner's folder (which
   * would otherwise leak through folder-share inheritance). `null` (subject root) is always allowed.
   */
  private async validateTargetFolder(
    folderId: number | null, subjectId: number, assistantId: number,
  ): Promise<Result<void>> {
    if (folderId === null) return Ok(undefined);
    const folder = await this.folderRepo.findById(folderId);
    if (isErr(folder)) return folder;
    if (!folder.value || folder.value.subject_id !== subjectId) {
      return Err("Ciljni folder nije pronađen u ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (folder.value.assistant_id !== assistantId) {
      return Err("Nemate dozvolu za ovaj folder", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return Ok(undefined);
  }

  /**
   * Effective permission = max(owner: full, direct document share, share of the containing folder).
   * Both share sources are evaluated and the strongest wins — a direct VIEW must not downgrade an
   * EDIT inherited from the folder (EDIT implies VIEW). owner > edit > view.
   */
  private async resolvePermission(doc: Document, assistantId: number): Promise<Result<DocumentPermission | null>> {
    if (doc.owner_assistant_id === assistantId) return Ok("owner");

    // Both share sources are independent — evaluate them together (the pool serialises them, but the
    // intent is one logical round-trip) so the strongest grant can win.
    const [direct, folderShare] = await Promise.all([
      this.repo.findDocumentShare(doc.id, assistantId),
      doc.folder_id !== null
        ? this.repo.findFolderShareForDocument(doc.folder_id, assistantId)
        : Promise.resolve(Ok<SharePermission | null>(null)),
    ]);
    if (isErr(direct)) return direct;
    if (isErr(folderShare)) return folderShare;

    // EDIT on either source wins; otherwise VIEW if either grants it; otherwise no access.
    if (direct.value === "edit" || folderShare.value === "edit") return Ok("edit");
    if (direct.value === "view" || folderShare.value === "view") return Ok("view");
    return Ok(null);
  }

  private toDto(doc: Document, permission: DocumentPermission): DocumentDto {
    return {
      id: doc.id,
      title: doc.title,
      subjectId: doc.subject_id,
      folderId: doc.folder_id,
      ownerAssistantId: doc.owner_assistant_id,
      content: doc.content,
      headerConfig: doc.header_config,
      footerConfig: doc.footer_config,
      sortOrder: doc.sort_order,
      permission,
      editingByAssistantId: doc.editing_by_assistant_id,
      editingExpiresAt: doc.editing_expires_at,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  private async loadOwned(id: number, assistantId: number): Promise<Result<Document>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (found.value.owner_assistant_id !== assistantId) {
      return Err("Nemate dozvolu za ovu radnju", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return Ok(found.value);
  }

  async getTree(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>> {
    return this.repo.findTreeBySubject(subjectId, assistantId);
  }

  async getById(id: number, assistantId: number): Promise<Result<DocumentDto>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const perm = await this.resolvePermission(found.value, assistantId);
    if (isErr(perm)) return perm;
    if (!perm.value) return Err("Nemate pristup ovom dokumentu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(this.toDto(found.value, perm.value));
  }

  async create(assistantId: number, dto: CreateDocumentDto): Promise<Result<DocumentDto>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const folderId = dto.folderId ?? null;
    const folderOk = await this.validateTargetFolder(folderId, dto.subjectId, assistantId);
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
    return Ok(this.toDto(created.value, "owner"));
  }

  async update(id: number, assistantId: number, dto: UpdateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const perm = await this.resolvePermission(found.value, assistantId);
    if (isErr(perm)) return perm;
    if (perm.value !== "owner" && perm.value !== "edit") {
      return Err("Nemate dozvolu za izmenu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const fields = {
      title: dto.title,
      content: dto.content !== undefined ? sanitizeTiptapDoc(dto.content) : undefined,
      headerConfig: dto.headerConfig,
      footerConfig: dto.footerConfig,
    };

    // Rich document content changes require a valid edit lease (race protection). Metadata-only
    // updates such as title/header/footer may pass through without a held editor session.
    const touchesLeasedContent = dto.content !== undefined;
    if (touchesLeasedContent) {
      if (!dto.editingSessionId) {
        return Err("Nedostaje sesija uređivanja", StatusByCode[ErrorCode.CONFLICT]);
      }
      const updated = await this.repo.updateWithLease(id, dto.editingSessionId, fields);
      if (isErr(updated)) return updated;
      if (!updated.value) return Err("Lease istekao ili preuzet", StatusByCode[ErrorCode.CONFLICT]);
      return Ok(this.toDto(updated.value, perm.value));
    }

    const updated = await this.repo.updateFields(id, fields);
    if (isErr(updated)) return updated;
    return Ok(this.toDto(updated.value, perm.value));
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.delete(id);
  }

  async duplicate(id: number, assistantId: number, dto: DuplicateDocumentDto): Promise<Result<DocumentDto>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const perm = await this.resolvePermission(found.value, assistantId);
    if (isErr(perm)) return perm;
    if (!perm.value) return Err("Nemate pristup ovom dokumentu", StatusByCode[ErrorCode.FORBIDDEN]);

    // Owner keeps the copy in place; a share-EDIT user gets a copy in the subject root as new owner.
    const source = found.value;
    const folderId = perm.value === "owner" ? source.folder_id : null;
    const max = await this.repo.maxSortOrder(source.subject_id, folderId);
    if (isErr(max)) return max;
    const copy = await this.repo.duplicate(source, {
      title: dto.title ?? `${source.title} (kopija)`,
      ownerAssistantId: assistantId,
      folderId,
      sortOrder: max.value + SORT_GAP,
    });
    if (isErr(copy)) return copy;
    return Ok(this.toDto(copy.value, "owner"));
  }

  async move(id: number, assistantId: number, dto: MoveDocumentDto): Promise<Result<DocumentDto>> {
    const owned = await this.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;
    if (!access.value) return Err("Nemate pristup ciljnom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const folderId = dto.folderId ?? null;
    const folderOk = await this.validateTargetFolder(folderId, dto.subjectId, assistantId);
    if (isErr(folderOk)) return folderOk;
    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const max = await this.repo.maxSortOrder(dto.subjectId, folderId);
      if (isErr(max)) return max;
      sortOrder = max.value + SORT_GAP;
    }
    const moved = await this.repo.move(id, { subjectId: dto.subjectId, folderId, sortOrder });
    if (isErr(moved)) return moved;
    return Ok(this.toDto(moved.value, "owner"));
  }

  async acquireLease(id: number, assistantId: number, dto: AcquireDocumentLeaseDto): Promise<Result<DocumentLeaseDto>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const perm = await this.resolvePermission(found.value, assistantId);
    if (isErr(perm)) return perm;
    if (perm.value !== "owner" && perm.value !== "edit") {
      return Err("Nemate dozvolu za uređivanje", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    const lease = await this.repo.acquireLease(id, assistantId, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return Err("Dokument se trenutno uređuje", StatusByCode[ErrorCode.CONFLICT]);
    return Ok({
      sessionId: lease.value.editingSessionId,
      byAssistantId: lease.value.editingByAssistantId,
      expiresAt: lease.value.editingExpiresAt,
    });
  }

  async refreshLease(id: number, _assistantId: number, dto: RefreshDocumentLeaseDto): Promise<Result<DocumentLeaseDto>> {
    const lease = await this.repo.refreshLease(id, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return Err("Lease istekao ili preuzet", StatusByCode[ErrorCode.CONFLICT]);
    return Ok({
      sessionId: lease.value.editingSessionId,
      byAssistantId: lease.value.editingByAssistantId,
      expiresAt: lease.value.editingExpiresAt,
    });
  }

  async releaseLease(id: number, _assistantId: number, dto: ReleaseDocumentLeaseDto): Promise<Result<void>> {
    // Best-effort: only clears the lease if this session still holds it.
    return this.repo.releaseLeaseBestEffort(id, dto.sessionId);
  }

  async getShares(documentId: number, requesterId: number): Promise<Result<DocumentShareListItem[]>> {
    const doc = await this.repo.findById(documentId);
    if (isErr(doc)) return doc;
    if (!doc.value) return Err("Dokument nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (doc.value.owner_assistant_id !== requesterId)
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.repo.listDocumentShares(documentId);
  }

  async share(documentId: number, ownerId: number, dto: ShareDocumentDto): Promise<Result<void>> {
    const owned = await this.loadOwned(documentId, ownerId);
    if (isErr(owned)) return owned;
    if (dto.assistantId === ownerId) {
      return Err("Ne možete podeliti dokument sa samim sobom", StatusByCode[ErrorCode.VALIDATION]);
    }
    // Recipient must be a member of the same subject as the document.
    const member = await this.subjectAssistantRepo.hasAccess(dto.assistantId, owned.value.subject_id);
    if (isErr(member)) return member;
    if (!member.value) return Err("Primalac nije član ovog predmeta", StatusByCode[ErrorCode.VALIDATION]);
    return this.repo.upsertDocumentShare(documentId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(documentId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwned(documentId, ownerId);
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

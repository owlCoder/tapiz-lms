import type { IDocumentFolderService } from "../../../Domain/services/documents/IDocumentFolderService";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { DocumentFolder } from "../../../Domain/models/DocumentFolder";
import type {
  CreateFolderDto, UpdateFolderDto, MoveFolderDto,
} from "../../../Domain/dto/documents/DocumentFolderDto";
import type { ShareFolderDto } from "../../../Domain/dto/documents/DocumentShareDto";
import { Ok, Err, isErr, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

const SORT_GAP = 100;

export class DocumentFolderService implements IDocumentFolderService {
  constructor(
    private readonly repo: IDocumentFolderRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  /**
   * Validates a target parent folder: it must exist, sit at the root level (depth ≤ 1), belong to
   * the same subject, and be owned by the acting assistant. This prevents nesting a folder under
   * another owner's folder, which would otherwise leak through folder-share inheritance.
   * `null` (directly under the subject) is always allowed.
   */
  private async validateParent(
    parentId: number | null, subjectId: number, assistantId: number,
  ): Promise<Result<void>> {
    if (parentId === null) return Ok(undefined);
    const parent = await this.repo.findById(parentId);
    if (isErr(parent)) return parent;
    if (!parent.value || parent.value.subject_id !== subjectId) {
      return Err("Roditeljski folder nije pronađen u ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (parent.value.parent_id !== null) {
      return Err("Dozvoljen je samo jedan nivo foldera", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (parent.value.assistant_id !== assistantId) {
      return Err("Nemate dozvolu za roditeljski folder", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return Ok(undefined);
  }

  private async loadOwned(id: number, assistantId: number): Promise<Result<DocumentFolder>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return Err("Folder nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (found.value.assistant_id !== assistantId) {
      return Err("Nemate dozvolu za ovu radnju", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return Ok(found.value);
  }

  async create(assistantId: number, dto: CreateFolderDto): Promise<Result<DocumentFolder>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const parentId = dto.parentId ?? null;
    const parentOk = await this.validateParent(parentId, dto.subjectId, assistantId);
    if (isErr(parentOk)) return parentOk;
    const max = await this.repo.maxSortOrder(dto.subjectId, parentId);
    if (isErr(max)) return max;
    return this.repo.create({
      name: dto.name,
      subjectId: dto.subjectId,
      parentId,
      assistantId,
      sortOrder: max.value + SORT_GAP,
    });
  }

  async update(id: number, assistantId: number, dto: UpdateFolderDto): Promise<Result<DocumentFolder>> {
    const owned = await this.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.update(id, { name: dto.name, sortOrder: dto.sortOrder });
  }

  async move(id: number, assistantId: number, dto: MoveFolderDto): Promise<Result<DocumentFolder>> {
    const owned = await this.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (isErr(access)) return access;
    if (!access.value) return Err("Nemate pristup ciljnom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);

    const parentId = dto.parentId ?? null;
    if (parentId === id) return Err("Folder ne može biti svoj roditelj", StatusByCode[ErrorCode.VALIDATION]);
    const parentOk = await this.validateParent(parentId, dto.subjectId, assistantId);
    if (isErr(parentOk)) return parentOk;

    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const max = await this.repo.maxSortOrder(dto.subjectId, parentId);
      if (isErr(max)) return max;
      sortOrder = max.value + SORT_GAP;
    }
    return this.repo.move(id, { subjectId: dto.subjectId, parentId, sortOrder });
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.deleteAndDetachDocuments(id);
  }

  async share(folderId: number, ownerId: number, dto: ShareFolderDto): Promise<Result<void>> {
    const owned = await this.loadOwned(folderId, ownerId);
    if (isErr(owned)) return owned;
    if (dto.assistantId === ownerId) {
      return Err("Ne možete podeliti folder sa samim sobom", StatusByCode[ErrorCode.VALIDATION]);
    }
    const member = await this.subjectAssistantRepo.hasAccess(dto.assistantId, owned.value.subject_id);
    if (isErr(member)) return member;
    if (!member.value) return Err("Primalac nije član ovog predmeta", StatusByCode[ErrorCode.VALIDATION]);
    return this.repo.upsertFolderShare(folderId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(folderId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.loadOwned(folderId, ownerId);
    if (isErr(owned)) return owned;
    return this.repo.removeFolderShare(folderId, targetAssistantId);
  }
}

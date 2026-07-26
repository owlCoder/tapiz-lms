import type { IDeckService } from "../../../Domain/services/decks/IDeckService";
import type { IDeckRepository } from "../../../Domain/repositories/deck/IDeckRepository";
import type { IDeckFolderRepository } from "../../../Domain/repositories/deckFolder/IDeckFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { DeckTreeDto } from "../../../Domain/dto/decks/DeckTreeDto";
import type {
  CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto, DeckDto,
} from "../../../Domain/dto/decks/DeckDto";
import type {
  AcquireDeckLeaseDto, RefreshDeckLeaseDto, ReleaseDeckLeaseDto, DeckLeaseDto,
} from "../../../Domain/dto/decks/DeckLeaseDto";
import type { ShareDeckDto, DeckSharedUnseenCountDto, DeckShareListItem } from "../../../Domain/dto/decks/DeckShareDto";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { sanitizeDeckContent } from "./deckSanitizer";
import { DeckAccessPolicy } from "./deckAccessPolicy";
import { toDeckDto, toDeckLeaseDto } from "./deckMappers";

const LEASE_TTL_SECONDS = 120;
const SORT_GAP = 100;

export class DeckService implements IDeckService {
  private readonly accessPolicy: DeckAccessPolicy;

  constructor(
    private readonly repo: IDeckRepository,
    folderRepo: IDeckFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {
    this.accessPolicy = new DeckAccessPolicy(repo, folderRepo, subjectAssistantRepo);
  }

  async getTree(subjectId: number, assistantId: number): Promise<Result<DeckTreeDto>> {
    return this.repo.findTreeBySubject(subjectId, assistantId);
  }

  async getById(id: number, assistantId: number): Promise<Result<DeckDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<DeckDto>;
    return Ok(toDeckDto(found.value.deck, found.value.permission));
  }

  async create(assistantId: number, dto: CreateDeckDto): Promise<Result<DeckDto>> {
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
    return Ok(toDeckDto(created.value, "owner"));
  }

  async update(id: number, assistantId: number, dto: UpdateDeckDto): Promise<Result<DeckDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za izmenu");
    if (isErr(found)) return found as Result<DeckDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }

    const fields = {
      title: dto.title,
      slides: dto.slides !== undefined ? sanitizeDeckContent(dto.slides) : undefined,
      deckConfig: dto.deckConfig,
    };

    // Slide content changes require a valid edit lease (race protection). Metadata-only
    // updates such as title/deckConfig may pass through without a held editor session.
    const touchesLeasedContent = dto.slides !== undefined;
    if (touchesLeasedContent) {
      if (!dto.editingSessionId) {
        return ErrCode(MessageCode.EDIT_SESSION_MISSING);
      }
      const updated = await this.repo.updateWithLease(id, dto.editingSessionId, fields);
      if (isErr(updated)) return updated;
      if (!updated.value) return ErrCode(MessageCode.LEASE_EXPIRED);
      return Ok(toDeckDto(updated.value, found.value.permission));
    }

    const updated = await this.repo.updateFields(id, fields);
    if (isErr(updated)) return updated;
    return Ok(toDeckDto(updated.value, found.value.permission));
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.delete(id);
  }

  async duplicate(id: number, assistantId: number, dto: DuplicateDeckDto): Promise<Result<DeckDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<DeckDto>;

    // Owner keeps the copy in place; a share-EDIT user gets a copy in the subject root as new owner.
    const source = found.value.deck;
    const folderId = found.value.permission === "owner" ? (dto.folderId ?? source.folder_id) : null;
    if (found.value.permission === "owner" && dto.folderId !== undefined && dto.folderId !== null) {
      const folderOk = await this.accessPolicy.validateTargetFolder(dto.folderId, source.subject_id, assistantId);
      if (isErr(folderOk)) return folderOk;
    }
    const max = await this.repo.maxSortOrder(source.subject_id, folderId);
    if (isErr(max)) return max;
    const copy = await this.repo.duplicate(source, {
      title: dto.title ?? `${source.title} (kopija)`,
      ownerAssistantId: assistantId,
      folderId,
      sortOrder: max.value + SORT_GAP,
    });
    if (isErr(copy)) return copy;
    return Ok(toDeckDto(copy.value, "owner"));
  }

  async move(id: number, assistantId: number, dto: MoveDeckDto): Promise<Result<DeckDto>> {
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
    return Ok(toDeckDto(moved.value, "owner"));
  }

  async acquireLease(id: number, assistantId: number, dto: AcquireDeckLeaseDto): Promise<Result<DeckLeaseDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za uređivanje");
    if (isErr(found)) return found as Result<DeckLeaseDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    const lease = await this.repo.acquireLease(id, assistantId, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.DECK_BEING_EDITED);
    return Ok(toDeckLeaseDto(lease.value));
  }

  async refreshLease(id: number, _assistantId: number, dto: RefreshDeckLeaseDto): Promise<Result<DeckLeaseDto>> {
    const lease = await this.repo.refreshLease(id, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.LEASE_EXPIRED);
    return Ok(toDeckLeaseDto(lease.value));
  }

  async releaseLease(id: number, _assistantId: number, dto: ReleaseDeckLeaseDto): Promise<Result<void>> {
    // Best-effort: only clears the lease if this session still holds it.
    return this.repo.releaseLeaseBestEffort(id, dto.sessionId);
  }

  async getShares(deckId: number, requesterId: number): Promise<Result<DeckShareListItem[]>> {
    const deck = await this.accessPolicy.loadOwned(deckId, requesterId);
    if (isErr(deck)) return ErrCode(MessageCode.ACCESS_DENIED);
    return this.repo.listDeckShares(deckId);
  }

  async share(deckId: number, ownerId: number, dto: ShareDeckDto): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(deckId, ownerId);
    if (isErr(owned)) return owned;
    if (dto.assistantId === ownerId) {
      return ErrCode(MessageCode.CANNOT_SHARE_WITH_SELF);
    }
    const member = await this.accessPolicy.ensureSubjectMember(dto.assistantId, owned.value.subject_id);
    if (isErr(member)) return member;
    return this.repo.upsertDeckShare(deckId, dto.assistantId, dto.permission, ownerId);
  }

  async unshare(deckId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>> {
    const owned = await this.accessPolicy.loadOwned(deckId, ownerId);
    if (isErr(owned)) return owned;
    return this.repo.removeDeckShare(deckId, targetAssistantId);
  }

  async countUnseenShares(assistantId: number): Promise<Result<DeckSharedUnseenCountDto>> {
    const count = await this.repo.countUnseenShares(assistantId);
    if (isErr(count)) return count;
    return Ok({ count: count.value });
  }

  async markSharesSeen(assistantId: number): Promise<Result<void>> {
    return this.repo.markSharesSeen(assistantId);
  }
}

import type { IDeckService } from "../../../Domain/services/decks/IDeckService";
import type { IDeckRepository } from "../../../Domain/repositories/deck/IDeckRepository";
import type { IDeckFolderRepository } from "../../../Domain/repositories/deckFolder/IDeckFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { DeckTreeDto } from "../../../Domain/dto/decks/DeckTreeDto";
import type {
  CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto, SetDeckLockDto, DeckDto,
} from "../../../Domain/dto/decks/DeckDto";
import type {
  AcquireDeckLeaseDto, RefreshDeckLeaseDto, ReleaseDeckLeaseDto, DeckLeaseDto,
} from "../../../Domain/dto/decks/DeckLeaseDto";
import type { ShareDeckDto, DeckSharedUnseenCountDto, DeckShareListItem } from "../../../Domain/dto/decks/DeckShareDto";
import type { DeckExportDto } from "../../../Domain/dto/decks/DeckExportDto";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { sanitizeDeckContent } from "./deckSanitizer";
import { DeckAccessPolicy } from "./deckAccessPolicy";
import { toDeckDto, toDeckLeaseDto } from "./deckMappers";

/*
 * How long an edit lease survives without a refresh. The client refreshes on a
 * timer, so this is really "how long after a tab dies before someone else may
 * edit" — a laptop lid closed mid-edit shouldn't lock the deck for colleagues,
 * but 2 minutes was short enough to hand the lease away during a brief sleep or
 * network drop and lose the editor's place.
 */
const LEASE_TTL_SECONDS = 30 * 60;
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

  /**
   * Export uses exactly the same gate as `getById` — owner, or a direct/folder-inherited share of
   * any strength. Anyone allowed to open a deck may take a PDF of it; a viewer who can already
   * read every slide on screen gains nothing new from a printable copy, so requiring `edit` here
   * would be a stricter rule than the deck model has anywhere else.
   */
  async getForExport(id: number, assistantId: number): Promise<Result<DeckExportDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<DeckExportDto>;
    const { deck } = found.value;
    return Ok({
      title: deck.title,
      content: deck.slides,
      defaultBackground: deck.deck_config?.background,
    });
  }

  /**
   * Everything a `.tapizdeck` archive carries, in one authorized read (view-or-better, matching
   * `getById`). Distinct from `getForExport`, which serves the PDF renderer: this one also returns
   * `subjectId`, because bundling the deck's images means resolving their storage scope.
   */
  async loadForArchive(id: number, assistantId: number): Promise<Result<{
    title: string;
    subjectId: number;
    content: unknown;
    deckConfig: unknown;
  }>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<never>;
    const { deck } = found.value;
    return Ok({
      title: deck.title,
      subjectId: deck.subject_id,
      content: deck.slides,
      deckConfig: deck.deck_config,
    });
  }

  /**
   * Checks that the caller may create a deck in this subject/folder, without writing anything.
   * Gates an import's unzip, which uploads the archive's images into that subject's storage scope.
   */
  async authorizeImport(
    assistantId: number,
    subjectId: number,
    folderId: number | null,
  ): Promise<Result<void>> {
    const access = await this.accessPolicy.ensureSubjectAccess(assistantId, subjectId, "Nemate pristup ovom predmetu");
    if (isErr(access)) return access as Result<void>;
    const folderOk = await this.accessPolicy.validateTargetFolder(folderId, subjectId, assistantId);
    if (isErr(folderOk)) return folderOk as Result<void>;
    return Ok(undefined);
  }

  /**
   * Same gates as `update`: owner/edit permission and no owner lock. An image upload writes into
   * the deck's media folder, so a viewer (or anyone holding only the implicit `subject` grant) must
   * not be able to add one, and a frozen deck must not accept new media either.
   */
  async authorizeImageUpload(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za izmenu");
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    if (found.value.deck.locked_at !== null) return ErrCode(MessageCode.DECK_LOCKED);
    return Ok({ subjectId: found.value.deck.subject_id });
  }

  /** View-or-better, matching `getById`: anyone who may open the deck may render its images. */
  async authorizeImageRead(id: number, assistantId: number): Promise<Result<{ subjectId: number }>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<{ subjectId: number }>;
    return Ok({ subjectId: found.value.deck.subject_id });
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

  /**
   * Creates a deck from an imported archive payload.
   *
   * Always a NEW deck, never an overwrite, so an accidental import cannot destroy existing work.
   * Slides are written through `updateFields` rather than `update`: a content write normally
   * requires a held edit lease, but nobody can hold one on a deck created a moment ago. Sanitized on
   * the same path as any other slide write, so an archive cannot smuggle in unsupported nodes.
   */
  async createFromImport(assistantId: number, params: {
    title: string;
    subjectId: number;
    folderId?: number | null;
    content: unknown;
    deckConfig?: unknown;
  }): Promise<Result<DeckDto>> {
    const created = await this.create(assistantId, {
      title: params.title,
      subjectId: params.subjectId,
      folderId: params.folderId ?? null,
    });
    if (isErr(created)) return created;

    const updated = await this.repo.updateFields(created.value.id, {
      slides: sanitizeDeckContent(params.content),
      deckConfig: params.deckConfig,
    });
    if (isErr(updated)) return updated;
    return Ok(toDeckDto(updated.value, "owner"));
  }

  async update(id: number, assistantId: number, dto: UpdateDeckDto): Promise<Result<DeckDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate dozvolu za izmenu");
    if (isErr(found)) return found as Result<DeckDto>;
    if (found.value.permission !== "owner" && found.value.permission !== "edit") {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    // The owner's lock outranks every write permission, including the owner's own: unlocking is the
    // only way back to editing, which is what makes the lock a deliberate state rather than a hint.
    if (found.value.deck.locked_at !== null) {
      return ErrCode(MessageCode.DECK_LOCKED);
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
    const owned = await this.accessPolicy.loadOwnedUnlocked(id, assistantId);
    if (isErr(owned)) return owned;
    return this.repo.delete(id);
  }

  async duplicate(id: number, assistantId: number, dto: DuplicateDeckDto): Promise<Result<DeckDto>> {
    const found = await this.accessPolicy.loadWithPermission(id, assistantId, "Nemate pristup ovoj prezentaciji");
    if (isErr(found)) return found as Result<DeckDto>;

    // Deliberately allowed on a locked deck: duplicating reads the source and writes a brand-new
    // row, so the frozen content is never touched. Working from a copy is in fact the intended way
    // to keep going once an owner has locked the original.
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
    const owned = await this.accessPolicy.loadOwnedUnlocked(id, assistantId);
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
    // Refusing the lease is what makes the editor open read-only on a locked deck, rather than
    // letting someone edit locally and only discover the refusal when autosave fires.
    if (found.value.deck.locked_at !== null) {
      return ErrCode(MessageCode.DECK_LOCKED);
    }
    const lease = await this.repo.acquireLease(id, assistantId, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.DECK_BEING_EDITED);
    return Ok(toDeckLeaseDto(lease.value));
  }

  async refreshLease(id: number, _assistantId: number, dto: RefreshDeckLeaseDto): Promise<Result<DeckLeaseDto>> {
    // No separate lock read here: `refreshLease` will not match a locked row (locking nulls the
    // lease columns), so an editor whose deck was locked mid-session loses the lease on its next
    // refresh tick and the UI drops to read-only.
    const lease = await this.repo.refreshLease(id, dto.sessionId, LEASE_TTL_SECONDS);
    if (isErr(lease)) return lease;
    if (!lease.value) return ErrCode(MessageCode.LEASE_EXPIRED);
    return Ok(toDeckLeaseDto(lease.value));
  }

  /**
   * Owner-only durable content freeze. Not the edit lease: this survives sessions, never expires on
   * its own, and cannot be taken or released by someone holding an `edit` share.
   */
  async setLock(id: number, assistantId: number, dto: SetDeckLockDto): Promise<Result<DeckDto>> {
    const owned = await this.accessPolicy.loadOwned(id, assistantId);
    if (isErr(owned)) return owned;
    if ((owned.value.locked_at !== null) === dto.locked) {
      return Ok(toDeckDto(owned.value, "owner"));
    }
    const updated = await this.repo.setLock(id, dto.locked, assistantId);
    if (isErr(updated)) return updated;
    return Ok(toDeckDto(updated.value, "owner"));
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

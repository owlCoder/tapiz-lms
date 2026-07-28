import type { IDeckRepository } from "../../../Domain/repositories/deck/IDeckRepository";
import type { IDeckFolderRepository } from "../../../Domain/repositories/deckFolder/IDeckFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Deck } from "../../../Domain/models/Deck";
import type { DeckPermission, SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import { Ok, Err, isErr, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

export function strongestDeckPermission(
  direct: SharePermission | null,
  folderShare: SharePermission | null,
): DeckPermission | null {
  if (direct === "edit" || folderShare === "edit") return "edit";
  if (direct === "view" || folderShare === "view") return "view";
  return null;
}

export class DeckAccessPolicy {
  constructor(
    private readonly repo: IDeckRepository,
    private readonly folderRepo: IDeckFolderRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async ensureSubjectAccess(assistantId: number, subjectId: number, message: string): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (isErr(access)) return access;
    if (!access.value) return Err(message, StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async ensureSubjectMember(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (isErr(access)) return access;
    if (!access.value) return ErrCode(MessageCode.RECIPIENT_NOT_MEMBER);
    return Ok(undefined);
  }

  async validateTargetFolder(folderId: number | null, subjectId: number, assistantId: number): Promise<Result<void>> {
    if (folderId === null) return Ok(undefined);
    const folder = await this.folderRepo.findById(folderId);
    if (isErr(folder)) return folder;
    if (!folder.value || folder.value.subject_id !== subjectId) {
      return ErrCode(MessageCode.TARGET_FOLDER_NOT_FOUND);
    }
    if (folder.value.assistant_id !== assistantId) {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    return Ok(undefined);
  }

  async resolvePermission(deck: Deck, assistantId: number): Promise<Result<DeckPermission | null>> {
    if (deck.owner_assistant_id === assistantId) return Ok("owner");

    const [direct, folderShare] = await Promise.all([
      this.repo.findDeckShare(deck.id, assistantId),
      deck.folder_id !== null
        ? this.repo.findFolderShareForDeck(deck.folder_id, assistantId)
        : Promise.resolve(Ok<SharePermission | null>(null)),
    ]);
    if (isErr(direct)) return direct;
    if (isErr(folderShare)) return folderShare;

    const shared = strongestDeckPermission(direct.value, folderShare.value);
    if (shared) return Ok(shared);

    /*
     * No share row — fall back to subject membership, which grants EDIT.
     *
     * Every assistant and co-assistant teaching a subject is a co-author of that subject's decks,
     * so requiring an explicit share before a colleague could fix a slide was pure friction. The
     * share rows still exist and still win when present (a deliberate `view` share is checked
     * above and returns first), but membership alone is now enough to edit.
     *
     * Checked last, and only on a miss, so the extra query stays off the path that shares already
     * satisfy. This does NOT weaken single-writer safety: concurrent editing is governed by the
     * edit lease (`acquireLease`/`updateWithLease`), which is orthogonal to permission level, so
     * exactly one member can be writing content at a time regardless of how many may edit.
     */
    const member = await this.subjectAssistantRepo.hasAccess(assistantId, deck.subject_id);
    if (isErr(member)) return member;
    return Ok(member.value ? "edit" : null);
  }

  async loadDeck(id: number): Promise<Result<Deck>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return ErrCode(MessageCode.DECK_NOT_FOUND);
    return Ok(found.value);
  }

  async loadOwned(id: number, assistantId: number): Promise<Result<Deck>> {
    const found = await this.loadDeck(id);
    if (isErr(found)) return found;
    if (found.value.owner_assistant_id !== assistantId) {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    return found;
  }

  /**
   * Owner-only, and the deck must be unlocked. Used by every mutation an owner can perform that a
   * lock is meant to stop (move, delete). Locking/unlocking itself uses `loadOwned` instead, since
   * the owner must obviously still be able to reach a locked deck to release it.
   */
  async loadOwnedUnlocked(id: number, assistantId: number): Promise<Result<Deck>> {
    const found = await this.loadOwned(id, assistantId);
    if (isErr(found)) return found;
    if (found.value.locked_at !== null) return ErrCode(MessageCode.DECK_LOCKED);
    return found;
  }

  async loadWithPermission(id: number, assistantId: number, deniedMessage: string): Promise<Result<{
    deck: Deck;
    permission: DeckPermission;
  }>> {
    const found = await this.loadDeck(id);
    if (isErr(found)) return found as Result<{ deck: Deck; permission: DeckPermission }>;
    const permissionResult = await this.resolvePermission(found.value, assistantId);
    if (isErr(permissionResult)) return permissionResult as Result<{ deck: Deck; permission: DeckPermission }>;
    if (!permissionResult.value) return Err(deniedMessage, StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok({ deck: found.value, permission: permissionResult.value });
  }
}

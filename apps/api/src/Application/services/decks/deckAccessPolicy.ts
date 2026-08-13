import type { IDeckRepository } from "../../../Domain/repositories/deck/IDeckRepository";
import type { IDeckFolderRepository } from "../../../Domain/repositories/deckFolder/IDeckFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Deck } from "../../../Domain/models/documents/Deck";
import type { DeckPermission, SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  SubjectContentAccessPolicy,
  strongestPermission,
} from "../shared/SubjectContentAccessPolicy";

/** Kept as the deck-typed name used across this domain; the rule itself is shared. */
export function strongestDeckPermission(
  direct: SharePermission | null,
  folderShare: SharePermission | null,
): DeckPermission | null {
  return strongestPermission(direct, folderShare);
}

/**
 * Deck access rules. Everything shared with documents lives in `SubjectContentAccessPolicy`;
 * this class adapts the deck repository's method names to that policy and adds the one rule
 * decks have and documents do not — the owner lock.
 */
export class DeckAccessPolicy extends SubjectContentAccessPolicy<Deck> {
  constructor(
    deckRepo: IDeckRepository,
    folderRepo: IDeckFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {
    super(
      {
        findById: (id) => deckRepo.findById(id),
        findDirectShare: (deckId, assistantId) => deckRepo.findDeckShare(deckId, assistantId),
        findFolderShare: (folderId, assistantId) => deckRepo.findFolderShareForDeck(folderId, assistantId),
      },
      folderRepo,
      subjectAssistantRepo,
      MessageCode.DECK_NOT_FOUND,
    );
  }

  /** Deck-named alias so call sites read in domain terms. */
  loadDeck(id: number): Promise<Result<Deck>> {
    return this.load(id);
  }

  /**
   * Owner-only, and the deck must be unlocked. Used by every owner mutation a lock is meant to
   * stop (move, delete). Locking/unlocking itself uses `loadOwned`, since the owner must still
   * be able to reach a locked deck in order to release it.
   */
  async loadOwnedUnlocked(id: number, assistantId: number): Promise<Result<Deck>> {
    const found = await this.loadOwned(id, assistantId);
    if (isErr(found)) return found;
    if (found.value.locked_at !== null) return ErrCode(MessageCode.DECK_LOCKED);
    return found;
  }

  /** Adapts the shared `{ item, permission }` result to this domain's `{ deck, permission }`. */
  async loadDeckWithPermission(
    id: number,
    assistantId: number,
    requireEdit = false,
  ): Promise<Result<{ deck: Deck; permission: DeckPermission }>> {
    const found = await this.loadWithPermission(id, assistantId, requireEdit);
    if (isErr(found)) return found;
    return Ok({ deck: found.value.item, permission: found.value.permission });
  }
}

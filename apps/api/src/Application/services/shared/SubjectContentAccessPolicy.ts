import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Ok, isErr, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

/** Permission level a share row can grant. `edit` implies `view`. */
export type SharePermission = "view" | "edit";

/** Effective permission on an item: `owner` > `edit` > `view`. */
export type EffectivePermission = "owner" | "edit" | "view";

/**
 * The shape this policy needs from a shareable item. Decks and documents both satisfy it,
 * which is what lets one policy serve both.
 */
export interface SubjectContentItem {
  id: number;
  subject_id: number;
  folder_id: number | null;
  owner_assistant_id: number;
}

/** The two share lookups the policy needs, named per-entity by the caller. */
export interface SharePort<T> {
  findById(id: number): Promise<Result<T | null>>;
  findDirectShare(itemId: number, assistantId: number): Promise<Result<SharePermission | null>>;
  findFolderShare(folderId: number, assistantId: number): Promise<Result<SharePermission | null>>;
}

/** The folder lookup used to validate a move/create target. */
export interface FolderPort {
  findById(id: number): Promise<Result<{ subject_id: number; assistant_id: number } | null>>;
}

/** Strongest of a direct share and an inherited folder share. */
export function strongestPermission(
  direct: SharePermission | null,
  folderShare: SharePermission | null,
): SharePermission | null {
  if (direct === "edit" || folderShare === "edit") return "edit";
  if (direct === "view" || folderShare === "view") return "view";
  return null;
}

/**
 * Access rules shared by documents and decks.
 *
 * These two domains have the same sharing model — owner, explicit share rows, inherited folder
 * shares, and subject membership — and previously carried two byte-identical copies of it. One
 * copy matters here beyond tidiness: this is authorization, so a fix applied to only one of the
 * pair would leave the other exploitable.
 *
 * `notFound` is the per-entity code so a missing deck and a missing document still read
 * differently to the client; everything else is genuinely identical.
 */
export class SubjectContentAccessPolicy<T extends SubjectContentItem> {
  constructor(
    private readonly repo: SharePort<T>,
    private readonly folderRepo: FolderPort,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly notFound: MessageCode,
  ) {}

  async ensureSubjectAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (isErr(access)) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return Ok(undefined);
  }

  async ensureSubjectMember(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (isErr(access)) return access;
    if (!access.value) return ErrCode(MessageCode.RECIPIENT_NOT_MEMBER);
    return Ok(undefined);
  }

  /** A target folder must exist, sit in the same subject, and belong to the caller. */
  async validateTargetFolder(folderId: number | null, subjectId: number, assistantId: number): Promise<Result<void>> {
    if (folderId === null) return Ok(undefined);
    const folder = await this.folderRepo.findById(folderId);
    if (isErr(folder)) return folder;
    if (!folder.value || folder.value.subject_id !== subjectId) {
      return ErrCode(MessageCode.TARGET_FOLDER_NOT_FOUND);
    }
    if (folder.value.assistant_id !== assistantId) return ErrCode(MessageCode.ACCESS_DENIED);
    return Ok(undefined);
  }

  /**
   * Resolves what `assistantId` may do with `item`.
   *
   * Order matters: an explicit share is checked before subject membership, because a deliberate
   * `view` share is how a colleague is *narrowed* to read-only on an item they would otherwise
   * be able to edit as a member of the subject. Reversing the two would silently discard that.
   *
   * Membership granting `edit` is intentional — every assistant teaching a subject co-authors
   * its documents and decks, matching how materials, posts and quizzes already behave. The
   * membership query runs last and only on a miss, so it stays off the path shares satisfy.
   *
   * This does not weaken single-writer safety: concurrent editing is governed by the edit lease
   * (`acquireLease`/`updateWithLease`), which is orthogonal to permission level.
   */
  async resolvePermission(item: T, assistantId: number): Promise<Result<EffectivePermission | null>> {
    if (item.owner_assistant_id === assistantId) return Ok("owner");

    const [direct, folderShare] = await Promise.all([
      this.repo.findDirectShare(item.id, assistantId),
      item.folder_id !== null
        ? this.repo.findFolderShare(item.folder_id, assistantId)
        : Promise.resolve(Ok<SharePermission | null>(null)),
    ]);
    if (isErr(direct)) return direct;
    if (isErr(folderShare)) return folderShare;

    const shared = strongestPermission(direct.value, folderShare.value);
    if (shared) return Ok(shared);

    const member = await this.subjectAssistantRepo.hasAccess(assistantId, item.subject_id);
    if (isErr(member)) return member;
    return Ok(member.value ? "edit" : null);
  }

  async load(id: number): Promise<Result<T>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return ErrCode(this.notFound);
    return Ok(found.value);
  }

  async loadOwned(id: number, assistantId: number): Promise<Result<T>> {
    const found = await this.load(id);
    if (isErr(found)) return found;
    if (found.value.owner_assistant_id !== assistantId) return ErrCode(MessageCode.ACCESS_DENIED);
    return found;
  }

  /**
   * Loads an item together with the caller's permission on it.
   *
   * `requireEdit` distinguishes the two failure modes the callers care about: no access at all
   * (`ACCESS_DENIED`) versus read-only access to something they asked to modify
   * (`EDIT_NOT_ALLOWED`) — the second is actionable, since asking the owner for edit rights fixes it.
   */
  async loadWithPermission(
    id: number,
    assistantId: number,
    requireEdit = false,
  ): Promise<Result<{ item: T; permission: EffectivePermission }>> {
    const found = await this.load(id);
    if (isErr(found)) return found;

    const permission = await this.resolvePermission(found.value, assistantId);
    if (isErr(permission)) return permission;
    if (!permission.value) return ErrCode(MessageCode.ACCESS_DENIED);
    if (requireEdit && permission.value === "view") return ErrCode(MessageCode.EDIT_NOT_ALLOWED);

    return Ok({ item: found.value, permission: permission.value });
  }
}

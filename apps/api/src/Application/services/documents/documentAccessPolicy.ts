import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Document } from "../../../Domain/models/Document";
import type { DocumentPermission, SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import { Ok, Err, isErr, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

export function strongestDocumentPermission(
  direct: SharePermission | null,
  folderShare: SharePermission | null,
): DocumentPermission | null {
  if (direct === "edit" || folderShare === "edit") return "edit";
  if (direct === "view" || folderShare === "view") return "view";
  return null;
}

export class DocumentAccessPolicy {
  constructor(
    private readonly repo: IDocumentRepository,
    private readonly folderRepo: IDocumentFolderRepository,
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

  async resolvePermission(doc: Document, assistantId: number): Promise<Result<DocumentPermission | null>> {
    if (doc.owner_assistant_id === assistantId) return Ok("owner");

    const [direct, folderShare] = await Promise.all([
      this.repo.findDocumentShare(doc.id, assistantId),
      doc.folder_id !== null
        ? this.repo.findFolderShareForDocument(doc.folder_id, assistantId)
        : Promise.resolve(Ok<SharePermission | null>(null)),
    ]);
    if (isErr(direct)) return direct;
    if (isErr(folderShare)) return folderShare;

    const shared = strongestDocumentPermission(direct.value, folderShare.value);
    if (shared) return Ok(shared);

    /*
     * No share row — fall back to subject membership, which grants EDIT. Same rule and same
     * reasoning as `deckAccessPolicy.resolvePermission`; see the note there.
     *
     * Behavior change for existing data: documents that were previously reachable only by their
     * owner become editable by the other assistants teaching that subject. That is deliberate —
     * it aligns docs with materials/posts/quizzes, which have always been subject-wide, and
     * removes the share step for people who are already co-authors of the subject.
     */
    const member = await this.subjectAssistantRepo.hasAccess(assistantId, doc.subject_id);
    if (isErr(member)) return member;
    return Ok(member.value ? "edit" : null);
  }

  async loadDocument(id: number): Promise<Result<Document>> {
    const found = await this.repo.findById(id);
    if (isErr(found)) return found;
    if (!found.value) return ErrCode(MessageCode.DOCUMENT_NOT_FOUND);
    return Ok(found.value);
  }

  async loadOwned(id: number, assistantId: number): Promise<Result<Document>> {
    const found = await this.loadDocument(id);
    if (isErr(found)) return found;
    if (found.value.owner_assistant_id !== assistantId) {
      return ErrCode(MessageCode.ACCESS_DENIED);
    }
    return found;
  }

  async loadWithPermission(id: number, assistantId: number, deniedMessage: string): Promise<Result<{
    document: Document;
    permission: DocumentPermission;
  }>> {
    const found = await this.loadDocument(id);
    if (isErr(found)) return found as Result<{ document: Document; permission: DocumentPermission }>;
    const permissionResult = await this.resolvePermission(found.value, assistantId);
    if (isErr(permissionResult)) return permissionResult as Result<{ document: Document; permission: DocumentPermission }>;
    if (!permissionResult.value) return Err(deniedMessage, StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok({ document: found.value, permission: permissionResult.value });
  }
}

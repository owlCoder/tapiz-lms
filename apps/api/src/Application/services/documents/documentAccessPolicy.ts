import type { IDocumentRepository } from "../../../Domain/repositories/document/IDocumentRepository";
import type { IDocumentFolderRepository } from "../../../Domain/repositories/documentFolder/IDocumentFolderRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Document } from "../../../Domain/models/documents/Document";
import type { DocumentPermission, SharePermission } from "../../../Domain/dto/documents/DocumentPermission";
import { Ok, isErr, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  SubjectContentAccessPolicy,
  strongestPermission,
} from "../shared/SubjectContentAccessPolicy";

/** Kept as the document-typed name used across this domain; the rule itself is shared. */
export function strongestDocumentPermission(
  direct: SharePermission | null,
  folderShare: SharePermission | null,
): DocumentPermission | null {
  return strongestPermission(direct, folderShare);
}

/**
 * Document access rules. The rules themselves live in `SubjectContentAccessPolicy` — this
 * class only adapts the document repository's method names to it.
 */
export class DocumentAccessPolicy extends SubjectContentAccessPolicy<Document> {
  constructor(
    repo: IDocumentRepository,
    folderRepo: IDocumentFolderRepository,
    subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {
    super(
      {
        findById: (id) => repo.findById(id),
        findDirectShare: (documentId, assistantId) => repo.findDocumentShare(documentId, assistantId),
        findFolderShare: (folderId, assistantId) => repo.findFolderShareForDocument(folderId, assistantId),
      },
      folderRepo,
      subjectAssistantRepo,
      MessageCode.DOCUMENT_NOT_FOUND,
    );
  }

  /** Document-named alias so call sites read in domain terms. */
  loadDocument(id: number): Promise<Result<Document>> {
    return this.load(id);
  }

  /** Adapts the shared `{ item, permission }` result to this domain's `{ document, permission }`. */
  async loadDocumentWithPermission(
    id: number,
    assistantId: number,
    requireEdit = false,
  ): Promise<Result<{ document: Document; permission: DocumentPermission }>> {
    const found = await this.loadWithPermission(id, assistantId, requireEdit);
    if (isErr(found)) return found;
    return Ok({ document: found.value.item, permission: found.value.permission });
  }
}

import type {
  IDocumentContentStore, StoredDocumentContent, StoredDocumentContentItem,
} from "../../Domain/ports/IDocumentContentStore";
import type { IFileStorageProvider } from "../../Domain/ports/IFileStorageProvider";
import type { TiptapDoc } from "../../Domain/dto/documents/TiptapContent";
import type { SubjectScopeResolver } from "./SubjectScopeResolver";

/** Folder prefix for body objects; kept apart from `documents/` (embedded images, media library). */
export const DOCUMENT_CONTENT_FOLDER = "document-content";
const LIST_PAGE_SIZE = 200;
/** Every scope SubjectScopeResolver produces starts here (`lms/faculty:…`, `lms/subject:…`). */
const LMS_ROOT_SCOPE = "lms";

/**
 * Document bodies as private JSON objects in Tapiz Storage, under the document's subject scope
 * so they count towards the same faculty quota as its images.
 */
export class StorageDocumentContentStore implements IDocumentContentStore {
  constructor(
    private readonly storage: IFileStorageProvider,
    private readonly scopeResolver: SubjectScopeResolver,
    readonly enabled: boolean,
  ) {}

  async put(params: {
    subjectId: number; documentId: number; version: number; content: TiptapDoc; actor: string;
  }): Promise<StoredDocumentContent> {
    const scope = await this.scopeResolver.resolveSubjectScope(params.subjectId);
    const buffer = Buffer.from(JSON.stringify(params.content), "utf8");
    const uploaded = await this.storage.upload(
      `document-${params.documentId}-v${params.version}.json`,
      "application/json",
      buffer,
      scope,
      params.actor,
      `${DOCUMENT_CONTENT_FOLDER}/${params.documentId}`,
      false,
    );
    return { fileId: uploaded.fileId, scope, bytes: buffer.byteLength };
  }

  async get(scope: string, fileId: string): Promise<TiptapDoc> {
    const result = await this.storage.download(fileId, scope);
    if (result.notModified) throw new Error(`Storage answered 304 for unconditional read of ${fileId}`);
    return JSON.parse(Buffer.from(result.body).toString("utf8")) as TiptapDoc;
  }

  delete(scope: string, fileId: string): Promise<void> {
    return this.storage.delete(fileId, scope, "system:document-content");
  }

  async listAll(cursor?: string): Promise<{ items: StoredDocumentContentItem[]; nextCursor: string | null }> {
    const page = await this.storage.list(LMS_ROOT_SCOPE, {
      folderPath: `${DOCUMENT_CONTENT_FOLDER}/`, cursor, limit: LIST_PAGE_SIZE, descendants: true,
    });
    return {
      items: page.items.map((item) => ({ fileId: item.fileId, createdAt: new Date(item.createdAt) })),
      nextCursor: page.nextCursor,
    };
  }

  deleteAnywhere(fileId: string): Promise<void> {
    // Storage accepts an ancestor scope, so the root reaches objects of deleted or moved subjects.
    return this.storage.delete(fileId, LMS_ROOT_SCOPE, "system:document-content-gc");
  }
}

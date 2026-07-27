import type { Result } from "../../../shared/result";
import type { DocumentTreeDto } from "../../dto/documents/DocumentTreeDto";
import type {
  CreateDocumentDto, UpdateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, DocumentDto,
} from "../../dto/documents/DocumentDto";
import type {
  AcquireDocumentLeaseDto, RefreshDocumentLeaseDto, ReleaseDocumentLeaseDto, DocumentLeaseDto,
} from "../../dto/documents/DocumentLeaseDto";
import type { ShareDocumentDto, SharedUnseenCountDto, DocumentShareListItem } from "../../dto/documents/DocumentShareDto";

export interface IDocumentService {
  getTree(subjectId: number, assistantId: number): Promise<Result<DocumentTreeDto>>;
  getById(id: number, assistantId: number): Promise<Result<DocumentDto>>;

  /**
   * Authorizes an inline-image upload and resolves the document's subject. Requires owner/edit —
   * embedding an image is a content edit. Mirrors `IDeckService.authorizeImageUpload`.
   */
  authorizeImageUpload(id: number, assistantId: number): Promise<Result<{ subjectId: number }>>;

  /** Authorizes resolving a signed URL for an embedded image (view-or-better, matching `getById`). */
  authorizeImageRead(id: number, assistantId: number): Promise<Result<{ subjectId: number }>>;
  create(assistantId: number, dto: CreateDocumentDto): Promise<Result<DocumentDto>>;
  update(id: number, assistantId: number, dto: UpdateDocumentDto): Promise<Result<DocumentDto>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
  duplicate(id: number, assistantId: number, dto: DuplicateDocumentDto): Promise<Result<DocumentDto>>;
  move(id: number, assistantId: number, dto: MoveDocumentDto): Promise<Result<DocumentDto>>;

  acquireLease(id: number, assistantId: number, dto: AcquireDocumentLeaseDto): Promise<Result<DocumentLeaseDto>>;
  refreshLease(id: number, assistantId: number, dto: RefreshDocumentLeaseDto): Promise<Result<DocumentLeaseDto>>;
  releaseLease(id: number, assistantId: number, dto: ReleaseDocumentLeaseDto): Promise<Result<void>>;

  getShares(documentId: number, requesterId: number): Promise<Result<DocumentShareListItem[]>>;
  share(documentId: number, ownerId: number, dto: ShareDocumentDto): Promise<Result<void>>;
  unshare(documentId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;

  countUnseenShares(assistantId: number): Promise<Result<SharedUnseenCountDto>>;
  markSharesSeen(assistantId: number): Promise<Result<void>>;
}

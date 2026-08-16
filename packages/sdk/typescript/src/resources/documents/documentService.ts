import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  DocumentDto, CreateDocumentDto, UpdateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, SharePermission,
  DocumentShareListItem,
} from "../../contracts/documents/models/DocumentDto";
import type { DocumentTreeDto } from "../../contracts/documents/models/DocumentTreeDto";
import type { DocumentLeaseDto, RealtimeTokenDto } from "../../contracts/documents/models/DocumentLeaseDto";
import type {
  InlineImageDto, InlineImageLibraryItemDto, InlineImageUrlDto,
} from "../../contracts/media/models/InlineImageDto";
import type {
  CreateDocumentTemplateDto, DocumentTemplateDetail, DocumentTemplateListItem,
  UpdateDocumentTemplateDto,
} from "../../contracts/documents/models/DocumentTemplateDto";

export const documentService = {
  tree: (subjectId: number) =>
    apiClient.get<DocumentTreeDto>(`/documents/subject/${subjectId}/tree`),

  get: (id: number) =>
    apiClient.get<DocumentDto>(`/documents/${id}`),

  create: (dto: CreateDocumentDto) =>
    apiClient.post<DocumentDto>("/documents", dto),

  update: (id: number, dto: UpdateDocumentDto) =>
    apiClient.patch<DocumentDto>(`/documents/${id}`, dto),

  delete: (id: number) =>
    apiClient.delete(`/documents/${id}`),

  duplicate: (id: number, dto: DuplicateDocumentDto = {}) =>
    apiClient.post<DocumentDto>(`/documents/${id}/duplicate`, dto),

  move: (id: number, dto: MoveDocumentDto) =>
    apiClient.post<DocumentDto>(`/documents/${id}/move`, dto),

  // --- faculty templates ---
  //
  // Scope is implicit: the API derives the faculty from the caller's token, so none of these take
  // a facultyId and an assistant can only ever reach their own faculty's library.

  listTemplates: () =>
    apiClient.get<DocumentTemplateListItem[]>("/documents/templates"),

  getTemplate: (id: number) =>
    apiClient.get<DocumentTemplateDetail>(`/documents/templates/${id}`),

  /** Saves an existing document as a reusable template for the caller's faculty. */
  createTemplate: (dto: CreateDocumentTemplateDto) =>
    apiClient.post<DocumentTemplateListItem>("/documents/templates", dto),

  updateTemplate: (id: number, dto: UpdateDocumentTemplateDto) =>
    apiClient.put<DocumentTemplateListItem>(`/documents/templates/${id}`, dto),

  deleteTemplate: (id: number) =>
    apiClient.delete(`/documents/templates/${id}`),

  // --- inline images ---

  /**
   * Uploads an image (JPEG/PNG/WebP, max 5 MB) and returns its storage id plus a signed URL.
   * Document content stores only the id: the sanitizer strips any `src`, so a `data:` URL can
   * never reach `documents.content`.
   */
  uploadImage: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<InlineImageDto>(`/documents/${id}/images`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  /** Re-signs an image URL; signed URLs expire, so call this when opening a document. */
  getImageUrl: (id: number, fileId: string) =>
    apiClient.get<InlineImageUrlDto>(`/documents/${id}/images/${fileId}`),

  /** Subject-scoped reusable image library shared by Docs and Decks. */
  listImageLibrary: (subjectId: number) =>
    apiClient.get<InlineImageLibraryItemDto[]>(`/media-library/subjects/${subjectId}/images`),

  /** Removes one reusable asset from the picker while preserving bytes still referenced by content. */
  deleteLibraryImage: (subjectId: number, fileId: string) =>
    apiClient.delete(`/media-library/subjects/${subjectId}/images/${fileId}`),

  // --- portable archive (.tapizdoc) ---

  /**
   * Downloads the document as a `.tapizdoc` archive: a ZIP holding the content plus every image it
   * uses, so the file opens correctly on another account or installation.
   */
  async downloadArchive(id: number, title?: string): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/documents/${id}/archive`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `${title?.trim() || `dokument-${id}`}.tapizdoc`);
  },

  /**
   * Downloads several documents as one ZIP of `.tapizdoc` archives.
   *
   * POST despite being a read: the id list would not fit reliably in a query string. Each ZIP entry
   * is a normal single-document archive, so unzipping gives files the existing import accepts.
   */
  async downloadArchiveBulk(ids: number[]): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.post("/documents/archive/bulk", { ids }, { responseType: "blob" });
    await downloads.downloadBlob(response.data as Blob, `dokumenti-${ids.length}.zip`);
  },

  /**
   * Imports a `.tapizdoc` archive as a NEW document in the given subject/folder. The destination is
   * passed explicitly rather than read from the file, because an archive from another installation
   * names subjects this one does not have.
   */
  importArchive: (file: File, subjectId: number, folderId?: number | null) => {
    const form = new FormData();
    form.append("file", file);
    form.append("subjectId", String(subjectId));
    if (folderId != null) form.append("folderId", String(folderId));
    return apiClient.post<DocumentDto>("/documents/import", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  // --- lease ---
  acquireLease: (id: number, sessionId: string) =>
    apiClient.post<DocumentLeaseDto>(`/documents/${id}/lease`, { sessionId }),

  refreshLease: (id: number, sessionId: string) =>
    apiClient.patch<DocumentLeaseDto>(`/documents/${id}/lease`, { sessionId }),

  releaseLease: (id: number, sessionId: string) =>
    apiClient.delete(`/documents/${id}/lease`, { data: { sessionId } }),

  /**
   * Short-lived Ably token scoped to this document's presence channel.
   *
   * Returned verbatim from Ably and handed straight to its SDK; the API key never reaches the
   * browser. Callers re-request on expiry rather than caching.
   */
  realtimeToken: (id: number) =>
    apiClient.post<RealtimeTokenDto>(`/documents/${id}/realtime-token`),

  // --- shares ---
  getShares: (id: number) =>
    apiClient.get<DocumentShareListItem[]>(`/documents/${id}/shares`),

  share: (id: number, assistantId: number, permission: SharePermission) =>
    apiClient.post(`/documents/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/documents/${id}/shares/${assistantId}`),
};

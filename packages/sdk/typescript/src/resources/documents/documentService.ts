import apiClient from "../../client/apiClient";
import type {
  DocumentDto, CreateDocumentDto, UpdateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, SharePermission,
  DocumentShareListItem,
} from "../../contracts/documents/models/DocumentDto";
import type { DocumentTreeDto } from "../../contracts/documents/models/DocumentTreeDto";
import type { DocumentLeaseDto, SharedUnseenCountDto } from "../../contracts/documents/models/DocumentLeaseDto";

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

  // --- lease ---
  acquireLease: (id: number, sessionId: string) =>
    apiClient.post<DocumentLeaseDto>(`/documents/${id}/lease`, { sessionId }),

  refreshLease: (id: number, sessionId: string) =>
    apiClient.patch<DocumentLeaseDto>(`/documents/${id}/lease`, { sessionId }),

  releaseLease: (id: number, sessionId: string) =>
    apiClient.delete(`/documents/${id}/lease`, { data: { sessionId } }),

  // --- shares ---
  getShares: (id: number) =>
    apiClient.get<DocumentShareListItem[]>(`/documents/${id}/shares`),

  share: (id: number, assistantId: number, permission: SharePermission) =>
    apiClient.post(`/documents/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/documents/${id}/shares/${assistantId}`),

  // --- shared badge ---
  unseenCount: () =>
    apiClient.get<SharedUnseenCountDto>("/documents/shared/unseen-count"),

  markSeen: () =>
    apiClient.post("/documents/shared/seen"),
};

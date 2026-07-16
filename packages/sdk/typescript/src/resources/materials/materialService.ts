import apiClient from "../../client/apiClient";
import type { MaterialSummaryDto } from "../../contracts/materials/models/MaterialSummaryDto";
import type { MaterialDetailDto } from "../../contracts/materials/models/MaterialDetailDto";
import type { MaterialAttachmentDto } from "../../contracts/materials/models/MaterialAttachmentDto";

export interface MaterialPage {
  data: MaterialSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}

export const materialService = {
  listBySubject: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<MaterialPage>(`/materials/subject/${subjectId}`, { params: { page, limit } }),

  listBySubjectGrouped: (subjectId: number) =>
    apiClient.get<MaterialSummaryDto[]>(`/materials/subject/${subjectId}/grouped`),

  get: (id: number) =>
    apiClient.get<MaterialDetailDto>(`/materials/${id}`),

  create: (subjectId: number, data: {
    title: string; description?: string; folder?: string;
    publishAt?: string | null; expiresAt?: string | null;
    notifyOnPublish?: boolean;
  }) => apiClient.post<MaterialDetailDto>(`/materials/subject/${subjectId}`, data),

  update: (id: number, data: {
    title?: string; description?: string; folder?: string;
    isPublished?: boolean; isLocked?: boolean;
    publishAt?: string | null; expiresAt?: string | null; lockAfter?: string | null;
    notifyOnPublish?: boolean;
  }) => apiClient.patch<MaterialDetailDto>(`/materials/${id}`, data),

  delete: (id: number) =>
    apiClient.delete<{ message: string }>(`/materials/${id}`),

  uploadAttachment: (materialId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<MaterialAttachmentDto>(`/materials/${materialId}/attachments`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAttachment: (materialId: number, attachmentId: number) =>
    apiClient.delete<{ message: string }>(`/materials/${materialId}/attachments/${attachmentId}`),

  getDownloadUrl: (attachmentId: number) =>
    apiClient.get<{ url: string }>(`/materials/attachments/${attachmentId}/download`),

  /** ZIP of every (visible) material attachment of the subject — bytes, not a URL. */
  downloadArchive: (subjectId: number) =>
    apiClient.get<Blob>(`/materials/subject/${subjectId}/archive`, { responseType: "blob" }),

  reorder: (orderedIds: number[]) =>
    apiClient.post<{ message: string }>(`/materials/reorder`, { orderedIds }),

  getPublicToken: (materialId: number) =>
    apiClient.get<{ token: string; expiresAt: string | null } | null>(`/materials/${materialId}/public-token`),

  createPublicToken: (materialId: number, expiresAt?: string | null) =>
    apiClient.post<{ token: string; expiresAt: string | null }>(`/materials/${materialId}/public-token`, { expiresAt }),

  revokePublicToken: (materialId: number) =>
    apiClient.delete<{ message: string }>(`/materials/${materialId}/public-token`),

  getPublicMaterial: (token: string) =>
    apiClient.get<{
      id: number; title: string; description: string; folder: string;
      attachments: Array<MaterialAttachmentDto & { downloadUrl: string | null }>;
    }>(`/public/materials/${token}`),
};

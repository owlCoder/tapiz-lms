import apiClient from "./apiClient";
import type { MaterialSummaryDto } from "../models/materials/MaterialSummaryDto";
import type { MaterialDetailDto } from "../models/materials/MaterialDetailDto";
import type { MaterialAttachmentDto } from "../models/materials/MaterialAttachmentDto";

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

  create: (subjectId: number, data: { title: string; description?: string; folder?: string }) =>
    apiClient.post<MaterialDetailDto>(`/materials/subject/${subjectId}`, data),

  update: (id: number, data: { title?: string; description?: string; folder?: string }) =>
    apiClient.patch<MaterialDetailDto>(`/materials/${id}`, data),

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

  reorder: (orderedIds: number[]) =>
    apiClient.post<{ message: string }>(`/materials/reorder`, { orderedIds }),
};

import apiClient from "../../../services/apiClient";

export interface DraftContent {
  title?: string;
  body?:  string;
  [key: string]: unknown;
}

export interface DraftDto {
  id:         number;
  entityType: string;
  entityId:   number | null;
  content:    DraftContent;
  updatedAt:  string;
  expiresAt:  string;
}

export const draftService = {
  save: (entityType: string, content: DraftContent, entityId?: number | null, subjectId?: number | null) =>
    apiClient.put<DraftDto>("/drafts", {
      entityType,
      entityId:  entityId ?? null,
      subjectId: subjectId ?? null,
      content,
    }),

  get: (entityType: string, entityId?: number | null) =>
    apiClient.get<DraftDto | null>(`/drafts/${entityType}`, {
      params: entityId ? { entityId } : {},
    }),

  delete: (entityType: string, entityId?: number | null) =>
    apiClient.delete<{ message: string }>(`/drafts/${entityType}`, {
      params: entityId ? { entityId } : {},
    }),
};

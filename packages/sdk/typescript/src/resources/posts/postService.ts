import apiClient from "../../services/apiClient";
import type { PostSummaryDto } from "../../features/posts/models/PostSummaryDto";

export interface PostPage {
  data: PostSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}
import type { PostDetailDto } from "../../features/posts/models/PostDetailDto";
import type { PostAttachmentDto } from "../../features/posts/models/PostAttachmentDto";

export const postService = {
  listBySubject: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PostPage>(`/posts/subject/${subjectId}`, { params: { page, limit } }),

  get: (id: number) =>
    apiClient.get<PostDetailDto>(`/posts/${id}`),

  create: (subjectId: number, data: {
    title: string; content: string; isPublished?: boolean;
    publishAt?: string | null; expiresAt?: string | null;
    notifyOnPublish?: boolean; publishToAllGroups?: boolean;
  }) => apiClient.post<PostDetailDto>(`/posts/subject/${subjectId}`, data),

  update: (id: number, data: {
    title?: string; content?: string; isPublished?: boolean;
    publishAt?: string | null; expiresAt?: string | null; lockAfter?: string | null;
    notifyOnPublish?: boolean; publishToAllGroups?: boolean;
  }) => apiClient.patch<PostDetailDto>(`/posts/${id}`, data),

  schedule: (id: number, data: { publishAt: string | null; notifyOnPublish?: boolean; publishToAllGroups?: boolean }) =>
    apiClient.patch<PostDetailDto>(`/posts/${id}/schedule`, data),

  delete: (id: number) =>
    apiClient.delete<{ message: string }>(`/posts/${id}`),

  uploadAttachment: (postId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<PostAttachmentDto>(`/posts/${postId}/attachments`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAttachment: (postId: number, attachmentId: number) =>
    apiClient.delete<{ message: string }>(`/posts/${postId}/attachments/${attachmentId}`),

  getDownloadUrl: (attachmentId: number) =>
    apiClient.get<{ url: string }>(`/posts/attachments/${attachmentId}/download`),
};

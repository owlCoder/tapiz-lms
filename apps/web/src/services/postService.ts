import apiClient from "./apiClient";
import type { PostSummaryDto } from "../models/posts/PostSummaryDto";

export interface PostPage {
  data: PostSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}
import type { PostDetailDto } from "../models/posts/PostDetailDto";
import type { PostAttachmentDto } from "../models/posts/PostAttachmentDto";

export const postService = {
  listBySubject: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PostPage>(`/posts/subject/${subjectId}`, { params: { page, limit } }),

  get: (id: number) =>
    apiClient.get<PostDetailDto>(`/posts/${id}`),

  create: (subjectId: number, data: { title: string; content: string; isPublished?: boolean }) =>
    apiClient.post<PostDetailDto>(`/posts/subject/${subjectId}`, data),

  update: (id: number, data: { title?: string; content?: string; isPublished?: boolean }) =>
    apiClient.patch<PostDetailDto>(`/posts/${id}`, data),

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

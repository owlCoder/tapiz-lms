import apiClient from "../../client/apiClient";
import type { PostSummaryDto } from "../../contracts/posts/models/PostSummaryDto";

export interface PostPage {
  data: PostSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}
import type { PostDetailDto } from "../../contracts/posts/models/PostDetailDto";
import type { PostAttachmentDto } from "../../contracts/posts/models/PostAttachmentDto";
import type { PollDto } from "../../contracts/posts/models/PollDto";
import type { PostTemplateDto } from "../../contracts/posts/models/PostTemplateDto";

export const postService = {
  listBySubject: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PostPage>(`/posts/subject/${subjectId}`, { params: { page, limit } }),

  get: (id: number) =>
    apiClient.get<PostDetailDto>(`/posts/${id}`),

  create: (subjectId: number, data: {
    title: string; content: string; isPublished?: boolean;
    publishAt?: string | null; expiresAt?: string | null;
    notifyOnPublish?: boolean; publishToAllGroups?: boolean;
    pollOptions?: { label: string }[]; pollClosesAt?: string | null;
  }) => apiClient.post<PostDetailDto>(`/posts/subject/${subjectId}`, data),

  votePoll: (postId: number, optionId: number) =>
    apiClient.post<PollDto>(`/posts/${postId}/poll/vote`, { optionId }),

  update: (id: number, data: {
    title?: string; content?: string; isPublished?: boolean;
    publishAt?: string | null; expiresAt?: string | null; lockAfter?: string | null;
    notifyOnPublish?: boolean; publishToAllGroups?: boolean;
    /** true pins the post to the top of its subject feed, false unpins. The timestamp is stamped server-side. */
    pinned?: boolean;
  }) => apiClient.patch<PostDetailDto>(`/posts/${id}`, data),

  schedule: (id: number, data: { publishAt: string | null; notifyOnPublish?: boolean; publishToAllGroups?: boolean }) =>
    apiClient.patch<PostDetailDto>(`/posts/${id}/schedule`, data),

  delete: (id: number) =>
    apiClient.delete<{ message: string }>(`/posts/${id}`),

  // ── Templates (reusable post skeletons, per assistant) ─────────────────────
  // Distinct from `draftService`, which autosaves one in-progress edit of a specific post.

  listTemplates: () =>
    apiClient.get<PostTemplateDto[]>("/posts/templates"),

  createTemplate: (data: { name: string; title?: string; content: string; subjectId?: number | null }) =>
    apiClient.post<PostTemplateDto>("/posts/templates", data),

  updateTemplate: (templateId: number, data: { name?: string; title?: string; content?: string }) =>
    apiClient.patch<PostTemplateDto>(`/posts/templates/${templateId}`, data),

  deleteTemplate: (templateId: number) =>
    apiClient.delete<{ ok: true }>(`/posts/templates/${templateId}`),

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

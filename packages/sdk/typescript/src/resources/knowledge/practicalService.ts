import apiClient from "../../client/apiClient";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  MySubmissionDto,
  SubmissionDto,
  ActivityAttachmentDto,
  SubmissionFileDto,
  UngradedSubmissionDto,
  DuplicateGroupDto,
} from "../../contracts/knowledge/models/PracticalActivity";

// ── Practical Activities ───────────────────────────────────────────────────────
export const practicalService = {
  list: (subjectId: number) =>
    apiClient.get<PracticalActivitySummaryDto[]>(`/knowledge/practical/subject/${subjectId}`),

  get: (activityId: number) =>
    apiClient.get<PracticalActivityDetailDto>(`/knowledge/practical/${activityId}`),

  create: (subjectId: number, data: {
    title: string;
    activityType?: string;
    description?: string;
    visibleFrom?: string;
    uploadsOpenAt?: string;
    uploadsCloseAt?: string;
    allowedMimeTypes?: string[];
    maxFileSizeMb?: number;
    scoreColumnId?: number;
  }) => apiClient.post<PracticalActivityDetailDto>(`/knowledge/practical/subject/${subjectId}`, data),

  update: (activityId: number, data: Partial<{
    title: string;
    activityType: string;
    description: string;
    visibleFrom: string | null;
    uploadsOpenAt: string | null;
    uploadsCloseAt: string | null;
    allowedMimeTypes: string[];
    maxFileSizeMb: number;
    scoreColumnId: number | null;
  }>) => apiClient.patch<PracticalActivityDetailDto>(`/knowledge/practical/${activityId}`, data),

  delete: (activityId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/practical/${activityId}`),

  uploadAttachment: (activityId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<ActivityAttachmentDto>(`/knowledge/practical/${activityId}/attachments`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteAttachment: (activityId: number, attachmentId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/practical/${activityId}/attachments/${attachmentId}`),

  getAttachmentDownloadUrl: (attachmentId: number) =>
    apiClient.get<{ url: string }>(`/knowledge/practical/attachments/${attachmentId}/download`),

  getAllSubmissions: (activityId: number) =>
    apiClient.get<SubmissionDto[]>(`/knowledge/practical/${activityId}/submissions`),

  /** Cross-subject grading queue: every ungraded submission across all activities the current assistant owns. */
  getGradingQueue: () =>
    apiClient.get<UngradedSubmissionDto[]>(`/knowledge/practical/grading-queue`),

  getMySubmission: (activityId: number) =>
    apiClient.get<MySubmissionDto | null>(`/knowledge/practical/${activityId}/my-submission`),

  uploadFile: (activityId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<SubmissionFileDto>(`/knowledge/practical/${activityId}/submit`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteFile: (activityId: number, fileId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/practical/${activityId}/submit/${fileId}`),

  getFileDownloadUrl: (fileId: number) =>
    apiClient.get<{ url: string }>(`/knowledge/practical/submission-files/${fileId}/download`),

  gradeSubmission: (submissionId: number, data: { score?: number; comment?: string }) =>
    apiClient.patch<{ message: string }>(`/knowledge/practical/submissions/${submissionId}/grade`, data),

  /** AntiCheat: exact-hash duplicate file groups within this activity's submissions. */
  getDuplicateGroups: (activityId: number) =>
    apiClient.get<DuplicateGroupDto[]>(`/knowledge/practical/${activityId}/duplicates`),
};

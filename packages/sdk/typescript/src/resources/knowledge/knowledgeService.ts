import apiClient from "../../client/apiClient";
import type { PageResult } from "../../shared/types/pagination";
import type { QuestionBankSummaryDto, QuestionBankDetailDto, QuestionDetailDto, QuestionDrawDto, QuestionTagDto, BankDeleteSummaryDto, BankAttemptExportRowDto } from "../../contracts/knowledge/models/QuestionBank";
import type {
  QuizSummaryDto, QuizDetailDto, QuizAttemptStartDto, AttemptResultDto, QuizResultsSummaryDto, QuizQuestionStatsDto,
} from "../../contracts/knowledge/models/Quiz";
import type {
  PracticalActivitySummaryDto, PracticalActivityDetailDto,
  MySubmissionDto, SubmissionDto, ActivityAttachmentDto, SubmissionFileDto,
} from "../../contracts/knowledge/models/PracticalActivity";

// ── Question Banks ─────────────────────────────────────────────────────────────
export const bankService = {
  list: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PageResult<QuestionBankSummaryDto>>(`/knowledge/banks/subject/${subjectId}?page=${page}&limit=${limit}`),

  get: (bankId: number) =>
    apiClient.get<QuestionBankDetailDto>(`/knowledge/banks/${bankId}`),

  getQuestions: (bankId: number, page = 1, limit = 10, search?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set("search", search);
    return apiClient.get<PageResult<QuestionDetailDto>>(`/knowledge/banks/${bankId}/questions?${params}`);
  },

  create: (subjectId: number, name: string) =>
    apiClient.post<QuestionBankDetailDto>(`/knowledge/banks/subject/${subjectId}`, { name }),

  update: (bankId: number, name: string) =>
    apiClient.patch<QuestionBankDetailDto>(`/knowledge/banks/${bankId}`, { name }),

  delete: (bankId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/banks/${bankId}`),

  getDeleteSummary: (bankId: number) =>
    apiClient.get<BankDeleteSummaryDto>(`/knowledge/banks/${bankId}/delete-summary`),

  getAttemptsExport: (bankId: number) =>
    apiClient.get<BankAttemptExportRowDto[]>(`/knowledge/banks/${bankId}/attempts-export`),

  addQuestion: (bankId: number, data: {
    text: string;
    type: "single" | "multiple" | "truefalse";
    points: number;
    explanation?: string;
    options: { text: string; is_correct: boolean }[];
  }) => apiClient.post<QuestionDetailDto>(`/knowledge/banks/${bankId}/questions`, data),

  addQuestionsBulk: (bankId: number, questions: Array<{
    text: string;
    type: "single" | "multiple" | "truefalse";
    points: number;
    explanation?: string;
    options: { text: string; is_correct: boolean }[];
  }>) => apiClient.post<QuestionDetailDto[]>(`/knowledge/banks/${bankId}/questions/bulk`, { questions }),

  updateQuestion: (bankId: number, questionId: number, data: Partial<{
    text: string;
    type: "single" | "multiple" | "truefalse";
    points: number;
    explanation: string;
    options: { text: string; is_correct: boolean }[];
  }>) => apiClient.patch<QuestionDetailDto>(`/knowledge/banks/${bankId}/questions/${questionId}`, data),

  deleteQuestion: (bankId: number, questionId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/banks/${bankId}/questions/${questionId}`),

  drawRandom: (bankId: number, count: number) =>
    apiClient.get<QuestionDrawDto[]>(`/knowledge/banks/${bankId}/random?count=${count}`),

  listTags: (bankId: number) =>
    apiClient.get<QuestionTagDto[]>(`/knowledge/banks/${bankId}/tags`),

  createTag: (bankId: number, name: string, color?: string) =>
    apiClient.post<QuestionTagDto>(`/knowledge/banks/${bankId}/tags`, { name, color }),

  updateTag: (tagId: number, name: string, color: string) =>
    apiClient.patch<QuestionTagDto>(`/knowledge/tags/${tagId}`, { name, color }),

  deleteTag: (tagId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/tags/${tagId}`),

  setQuestionTags: (questionId: number, tagIds: number[]) =>
    apiClient.put<{ message: string }>(`/knowledge/questions/${questionId}/tags`, { tagIds }),

  setBulkQuestionTags: (assignments: Array<{ questionId: number; tagIds: number[] }>) =>
    apiClient.put<{ message: string }>(`/knowledge/questions/bulk-tags`, { assignments }),

  importBank: (subjectId: number, name: string, questions: Array<{
    text: string;
    type: "single" | "multiple" | "truefalse";
    points: number;
    explanation?: string;
    options: { text: string; is_correct: boolean }[];
    tags?: { name: string; color: string }[];
  }>) => apiClient.post<{ id: number; name: string; questionCount: number }>(
    `/knowledge/banks/subject/${subjectId}/import`,
    { name, questions },
  ),

  drawByDistribution: (bankId: number, distribution: { tagId: number; count: number }[]) =>
    apiClient.post<QuestionDrawDto[]>(`/knowledge/banks/${bankId}/draw-by-distribution`, { distribution }),
};

// ── Quizzes ────────────────────────────────────────────────────────────────────
export const quizService = {
  list: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PageResult<QuizSummaryDto>>(`/knowledge/quizzes/subject/${subjectId}?page=${page}&limit=${limit}`),

  get: (quizId: number) =>
    apiClient.get<QuizDetailDto>(`/knowledge/quizzes/${quizId}`),

  create: (subjectId: number, data: {
    title: string;
    questionIds: number[];
    opensAt?: string;
    closesAt?: string;
    durationMinutes?: number;
    maxAttempts?: number;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    showResultsAfter?: "submission" | "closing";
    showDetailedResults?: boolean;
    scoreColumnId?: number;
    penaltyPercent?: number;
    drawCount?: number;
  }) => apiClient.post<QuizDetailDto>(`/knowledge/quizzes/subject/${subjectId}`, data),

  update: (quizId: number, data: Partial<{
    title: string;
    questionIds: number[];
    opensAt: string | null;
    closesAt: string | null;
    durationMinutes: number | null;
    maxAttempts: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    showResultsAfter: "submission" | "closing";
    showDetailedResults: boolean;
    scoreColumnId: number | null;
    penaltyPercent: number | null;
    drawCount: number | null;
  }>) => apiClient.patch<QuizDetailDto>(`/knowledge/quizzes/${quizId}`, data),

  delete: (quizId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/quizzes/${quizId}`),

  getResults: (quizId: number) =>
    apiClient.get<QuizResultsSummaryDto>(`/knowledge/quizzes/${quizId}/results`),

  getQuestionStats: (quizId: number) =>
    apiClient.get<QuizQuestionStatsDto>(`/knowledge/quizzes/${quizId}/question-stats`),

  // Student
  start: (quizId: number) =>
    apiClient.post<QuizAttemptStartDto>(`/knowledge/quizzes/${quizId}/start`, {}),

  saveDraft: (attemptId: number, answers: Record<number, number[]>) =>
    apiClient.patch<{ ok: boolean }>(`/knowledge/attempts/${attemptId}/draft`, { answers }),

  submit: (attemptId: number, answers: { questionId: number; selectedOptions: number[] }[]) =>
    apiClient.post<AttemptResultDto>(`/knowledge/attempts/${attemptId}/submit`, { answers }),

  getResult: (attemptId: number) =>
    apiClient.get<AttemptResultDto>(`/knowledge/attempts/${attemptId}/result`),

  getMyAttempts: (quizId: number) =>
    apiClient.get<AttemptResultDto[]>(`/knowledge/quizzes/${quizId}/my-attempts`),

  getAttemptResultForAssistant: (attemptId: number) =>
    apiClient.get<AttemptResultDto>(`/knowledge/attempts/${attemptId}/result-assistant`),
};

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
};

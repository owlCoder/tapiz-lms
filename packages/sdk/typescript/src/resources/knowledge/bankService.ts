import apiClient from "../../client/apiClient";
import type { PageResult } from "../../shared/types/pagination";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  QuestionDetailDto,
  QuestionDrawDto,
  QuestionTagDto,
  BankDeleteSummaryDto,
  BankAttemptExportRowDto,
} from "../../contracts/knowledge/models/QuestionBank";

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

  linkSubject: (bankId: number, subjectId: number) =>
    apiClient.post<{ message: string }>(`/knowledge/banks/${bankId}/subjects/${subjectId}`),

  unlinkSubject: (bankId: number, subjectId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/banks/${bankId}/subjects/${subjectId}`),
};

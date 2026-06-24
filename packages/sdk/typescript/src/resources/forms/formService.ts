// API calls for form CRUD, responses, sharing, and public/student form access.
import { Form, FormShare, FormSharePermission } from "../../contracts/forms/models/Form";
import { FormQuestion } from "../../contracts/forms/models/FormQuestion";
import { FormResponsesData } from "../../contracts/forms/models/FormResponsesData";
import { FormResponseStatsDto } from "../../contracts/forms/models/FormResponseStats";
import { StudentFormSummary, StudentFormResponse, StudentFormDetail } from "../../contracts/forms/models/StudentForm";
import apiClient from "../../client/apiClient";

export const formService = {
  list: () => apiClient.get<Form[]>("/forms"),

  get: (id: number) => apiClient.get<Form>(`/forms/${id}`),

  create: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    subjectId?: number | null;
    openAt?: string | null;
    closeAt?: string | null;
    questions: FormQuestion[]
  }) =>
    apiClient.post<{ id: number; publicToken: string }>("/forms", data),

  update: (id: number, data: Partial<{
    title: string;
    description: string;
    publicToken: string;
    questions: FormQuestion[];
    isActive: boolean;
    openAt: string | null;
    closeAt: string | null;
  }>) =>
    apiClient.put<{ message: string }>(`/forms/${id}`, data),

  delete: (id: number) => apiClient.delete<{ message: string }>(`/forms/${id}`),

  setResultsPublic: (id: number, isResultsPublic: boolean) =>
    apiClient.put<{ message: string }>(`/forms/${id}`, { isResultsPublic }),

  getResponses: (id: number) => apiClient.get<FormResponsesData>(`/forms/${id}/responses`),
  getResponseStats: (id: number) => apiClient.get<FormResponseStatsDto>(`/forms/${id}/response-stats`),

  deleteResponse: (formId: number, responseId: number) =>
    apiClient.delete<{ message: string }>(`/forms/${formId}/responses/${responseId}`),

  updateResponse: (formId: number, responseId: number, answers: Record<string, string | string[]>) =>
    apiClient.put<{ message: string }>(`/forms/${formId}/responses/${responseId}`, { answers }),

  getPublic: (token: string) =>
    apiClient.get<Form>(`/forms/public/${token}`),

  submitPublic: (token: string, answers: Record<string, string | string[]>) =>
    apiClient.post<{ message: string }>(`/forms/public/${token}/submit`, { answers }),

  getPublicResults: (token: string) =>
    apiClient.get<{ stats: FormResponseStatsDto; data: FormResponsesData | null }>(`/forms/public/${token}/results`),

  // --- student (subject-linked forms) ---
  /** Open, subject-linked forms for a subject the student is enrolled in. */
  listOpenForSubject: (subjectId: number) =>
    apiClient.get<StudentFormSummary[]>(`/forms/subject/${subjectId}/open`),

  /** Fetch a form for an enrolled student to fill (enforces enrollment/open window). */
  getStudentView: (id: number) =>
    apiClient.get<StudentFormDetail>(`/forms/${id}/student-view`),

  /** The student's own previously-submitted response, or null. */
  getMyResponse: (id: number) =>
    apiClient.get<StudentFormResponse | null>(`/forms/${id}/my-response`),

  /** Submit an authenticated student response (tracked by student id). */
  submitAuth: (id: number, answers: Record<string, string | string[]>) =>
    apiClient.post<{ message: string; id: number }>(`/forms/${id}/submit-auth`, { answers }),

  // --- sharing (owner only) ---
  listShares: (id: number) => apiClient.get<FormShare[]>(`/forms/${id}/shares`),

  share: (id: number, assistantId: number, permission: FormSharePermission) =>
    apiClient.post<{ message: string }>(`/forms/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete<{ message: string }>(`/forms/${id}/shares/${assistantId}`),
};

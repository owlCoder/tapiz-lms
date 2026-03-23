import apiClient from "./apiClient";

export type QuestionType = "text" | "number" | "textarea" | "select" | "radio" | "checkbox";

export interface FormQuestion {
  id?: number;
  label: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  position?: number;
}

export interface Form {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  createdAt: string;
  responses?: number;
  questions?: FormQuestion[];
}

export interface FormResponse {
  id: number;
  answers: Record<string, string | string[]>;
  submittedAt: string;
}

export interface FormResponsesData {
  questions: { id: number; label: string; type: string; position: number }[];
  responses: FormResponse[];
}

export const formService = {
  list: () => apiClient.get<Form[]>("/forms"),

  get: (id: number) => apiClient.get<Form>(`/forms/${id}`),

  create: (data: { title: string; description?: string; questions: FormQuestion[] }) =>
    apiClient.post<{ id: number; publicToken: string }>("/forms", data),

  update: (id: number, data: Partial<{ title: string; description: string; questions: FormQuestion[]; isActive: boolean }>) =>
    apiClient.put<{ message: string }>(`/forms/${id}`, data),

  delete: (id: number) => apiClient.delete<{ message: string }>(`/forms/${id}`),

  getResponses: (id: number) => apiClient.get<FormResponsesData>(`/forms/${id}/responses`),

  // Public (no auth)
  getPublic: (token: string) =>
    apiClient.get<Form>(`/forms/public/${token}`),

  submitPublic: (token: string, answers: Record<string, string | string[]>) =>
    apiClient.post<{ message: string }>(`/forms/public/${token}/submit`, { answers }),
};

import { Form } from "../models/forms/Form";
import { FormQuestion } from "../models/forms/FormQuestion";
import { FormResponsesData } from "../models/forms/FormResponsesData";
import apiClient from "./apiClient";

export const formService = {
  list: () => apiClient.get<Form[]>("/forms"),

  get: (id: number) => apiClient.get<Form>(`/forms/${id}`),

  // Kreiranje – sada uključuje i publicToken (opciono)
  create: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    questions: FormQuestion[]
  }) =>
    apiClient.post<{ id: number; publicToken: string }>("/forms", data),

  // Ažuriranje – omogućava izmenu publicToken-a, naslova, opisa, pitanja, statusa
  update: (id: number, data: Partial<{
    title: string;
    description: string;
    publicToken: string;
    questions: FormQuestion[];
    isActive: boolean;
  }>) =>
    apiClient.put<{ message: string }>(`/forms/${id}`, data),

  delete: (id: number) => apiClient.delete<{ message: string }>(`/forms/${id}`),

  getResponses: (id: number) => apiClient.get<FormResponsesData>(`/forms/${id}/responses`),

  getPublic: (token: string) =>
    apiClient.get<Form>(`/forms/public/${token}`),

  submitPublic: (token: string, answers: Record<string, string | string[]>) =>
    apiClient.post<{ message: string }>(`/forms/public/${token}/submit`, { answers }),
};
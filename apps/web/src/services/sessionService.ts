// API calls for session creation and active-session polling.
import apiClient from "./apiClient";
import type { Session } from "../models/sessions/Session";
import type { QRGenerateResponse } from "../models/qr/QRGenerateResponse";

export const sessionService = {
  generate: (subjectId: number, sessionNumber: number, sessionType?: string) =>
    apiClient.post<QRGenerateResponse>("/sessions/generate", { subjectId, sessionNumber, sessionType }),
  rotate: (sessionId: number) =>
    apiClient.post<QRGenerateResponse>(`/sessions/rotate/${sessionId}`, {}),
  invalidate: (sessionId: number) =>
    apiClient.post<{ message: string }>("/sessions/invalidate", { sessionId }),
  getAll: (subjectId: number) =>
    apiClient.get<Session[]>(`/sessions?subjectId=${subjectId}`),
  getForStudent: (subjectId: number) =>
    apiClient.get<Session[]>(`/sessions/student?subjectId=${subjectId}`),
  getActive: (subjectId: number) =>
    apiClient.get<QRGenerateResponse[]>(`/sessions/active?subjectId=${subjectId}`),
  delete: (sessionId: number) =>
    apiClient.delete<{ message: string }>(`/sessions/${sessionId}`),
};
import apiClient from "./apiClient";
import type { Session, QRGenerateResponse } from "../types";

export const sessionService = {
  generate: (subjectId: number, sessionNumber: number) =>
    apiClient.post<QRGenerateResponse>("/sessions/generate", { subjectId, sessionNumber }),
  getAll: (subjectId: number) =>
    apiClient.get<Session[]>(`/sessions?subjectId=${subjectId}`),
};

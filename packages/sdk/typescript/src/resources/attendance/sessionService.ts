// API calls for session creation and active-session polling.
import type { AxiosResponse } from "axios";
import type { Session } from "../../shared/models/Session";
import type { QRGenerateResponse } from "../../shared/models/QRGenerateResponse";
import { sessionApi } from "../../client/generatedApi";
import { SessionGenerateRequestSessionTypeEnum } from "../../generated/model/session-generate-request";

export const sessionService = {
  generate: (subjectId: number, sessionNumber: number, sessionType?: string) =>
    sessionApi.sessionGenerate({
      subjectId,
      sessionNumber,
      sessionType: sessionType as SessionGenerateRequestSessionTypeEnum | undefined,
    }) as Promise<AxiosResponse<QRGenerateResponse>>,
  rotate: (sessionId: number) =>
    sessionApi.sessionRotate(sessionId) as Promise<AxiosResponse<QRGenerateResponse>>,
  invalidate: (sessionId: number) =>
    sessionApi.sessionInvalidate({ sessionId }) as Promise<AxiosResponse<{ message: string }>>,
  // `sessionList`'s generated type also carries a joined `subject`; legacy callers only read
  // the Session fields, so the extra field is additive and the cast goes through `unknown`.
  getAll: (subjectId: number) =>
    sessionApi.sessionList(subjectId) as unknown as Promise<AxiosResponse<Session[]>>,
  // `sessionStudent` returns a trimmed projection (no qrToken/qrExpiresAt); legacy typed it as
  // full `Session[]` despite never actually receiving those fields from this endpoint.
  getForStudent: (subjectId: number) =>
    sessionApi.sessionStudent(subjectId) as unknown as Promise<AxiosResponse<Session[]>>,
  getActive: (subjectId: number) =>
    sessionApi.sessionActive(subjectId) as Promise<AxiosResponse<QRGenerateResponse[]>>,
  delete: (sessionId: number) =>
    sessionApi.sessionDelete(sessionId) as Promise<AxiosResponse<{ message: string }>>,
};
import apiClient from "../../client/apiClient";
export type ReleaseContentType = "material" | "post" | "form" | "quiz" | "practical" | "document" | "deck";
export type ReleaseCalendarEntry = { id: number; contentType: ReleaseContentType; contentId: number; subjectId: number; title: string; releaseAt: string; createdByUserId: number; updatedByUserId: number; createdAt: string; updatedAt: string };
export const releaseCalendarService = {
  list: (query: { startsAt: string; endsAt: string; subjectId?: number }) => apiClient.get<ReleaseCalendarEntry[]>("/release-calendar", { params: query }),
  schedule: (input: { contentType: ReleaseContentType; contentId: number; subjectId: number; title: string; releaseAt: string }) => apiClient.post<ReleaseCalendarEntry>("/release-calendar", input),
  unschedule: (id: number) => apiClient.delete<{ ok: true }>(`/release-calendar/${id}`),
};

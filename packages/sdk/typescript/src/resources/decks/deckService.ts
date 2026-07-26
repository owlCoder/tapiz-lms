import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  DeckDto, CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto,
  DeckShareListItem, DeckSharePermission,
} from "../../contracts/decks/models/DeckDto";
import type { DeckTreeDto } from "../../contracts/decks/models/DeckTreeDto";
import type { DeckLeaseDto, DeckSharedUnseenCountDto } from "../../contracts/decks/models/DeckLeaseDto";

export const deckService = {
  tree: (subjectId: number) =>
    apiClient.get<DeckTreeDto>(`/decks/subject/${subjectId}/tree`),

  get: (id: number) =>
    apiClient.get<DeckDto>(`/decks/${id}`),

  create: (dto: CreateDeckDto) =>
    apiClient.post<DeckDto>("/decks", dto),

  update: (id: number, dto: UpdateDeckDto) =>
    apiClient.patch<DeckDto>(`/decks/${id}`, dto),

  delete: (id: number) =>
    apiClient.delete(`/decks/${id}`),

  duplicate: (id: number, dto: DuplicateDeckDto = {}) =>
    apiClient.post<DeckDto>(`/decks/${id}/duplicate`, dto),

  move: (id: number, dto: MoveDeckDto) =>
    apiClient.post<DeckDto>(`/decks/${id}/move`, dto),

  /** Owner-only durable content freeze; unrelated to the edit lease below. */
  setLock: (id: number, locked: boolean) =>
    apiClient.post<DeckDto>(`/decks/${id}/lock`, { locked }),

  /**
   * Downloads the deck as a PDF, one slide per page. Same blob flow as
   * `timetableService.downloadVersionPdf` and `billingService.downloadPdf`: the API renders via
   * the PDF service and streams the bytes back over the authenticated request, so no deck
   * content is ever posted from the browser to a second origin.
   */
  async downloadPdf(id: number, title?: string): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/decks/${id}/pdf`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `${title?.trim() || `prezentacija-${id}`}.pdf`);
  },

  // --- lease ---
  acquireLease: (id: number, sessionId: string) =>
    apiClient.post<DeckLeaseDto>(`/decks/${id}/lease`, { sessionId }),

  refreshLease: (id: number, sessionId: string) =>
    apiClient.patch<DeckLeaseDto>(`/decks/${id}/lease`, { sessionId }),

  releaseLease: (id: number, sessionId: string) =>
    apiClient.delete(`/decks/${id}/lease`, { data: { sessionId } }),

  // --- shares ---
  getShares: (id: number) =>
    apiClient.get<DeckShareListItem[]>(`/decks/${id}/shares`),

  share: (id: number, assistantId: number, permission: DeckSharePermission) =>
    apiClient.post(`/decks/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/decks/${id}/shares/${assistantId}`),

  // --- shared badge ---
  unseenCount: () =>
    apiClient.get<DeckSharedUnseenCountDto>("/decks/shared/unseen-count"),

  markSeen: () =>
    apiClient.post("/decks/shared/seen"),
};

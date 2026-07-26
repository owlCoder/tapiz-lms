import apiClient from "../../client/apiClient";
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

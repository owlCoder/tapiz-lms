import apiClient from "../../client/apiClient";
import type {
  DeckFolderNodeDto, CreateDeckFolderDto, UpdateDeckFolderDto, MoveDeckFolderDto,
} from "../../contracts/decks/models/DeckFolderDto";
import type { DeckSharePermission } from "../../contracts/decks/models/DeckDto";

export const deckFolderService = {
  create: (dto: CreateDeckFolderDto) =>
    apiClient.post<DeckFolderNodeDto>("/deck-folders", dto),

  update: (id: number, dto: UpdateDeckFolderDto) =>
    apiClient.patch<DeckFolderNodeDto>(`/deck-folders/${id}`, dto),

  move: (id: number, dto: MoveDeckFolderDto) =>
    apiClient.post<DeckFolderNodeDto>(`/deck-folders/${id}/move`, dto),

  delete: (id: number) =>
    apiClient.delete(`/deck-folders/${id}`),

  share: (id: number, assistantId: number, permission: DeckSharePermission) =>
    apiClient.post(`/deck-folders/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/deck-folders/${id}/shares/${assistantId}`),
};

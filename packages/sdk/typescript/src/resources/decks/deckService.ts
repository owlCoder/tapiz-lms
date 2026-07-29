import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  DeckDto, CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto,
  DeckShareListItem, DeckSharePermission,
} from "../../contracts/decks/models/DeckDto";
import type { DeckTreeDto } from "../../contracts/decks/models/DeckTreeDto";
import type { DeckLeaseDto, RealtimeTokenDto } from "../../contracts/decks/models/DeckLeaseDto";
import type { InlineImageDto, InlineImageUrlDto } from "../../contracts/media/models/InlineImageDto";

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

  // --- portable archive (.tapizdeck) ---

  /**
   * Downloads the deck as a `.tapizdeck` archive: a ZIP holding the slides plus every image they
   * use, so the file opens correctly on another account or installation. Same authenticated blob
   * flow as `downloadPdf`.
   */
  async downloadArchive(id: number, title?: string): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/decks/${id}/archive`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `${title?.trim() || `prezentacija-${id}`}.tapizdeck`);
  },

  /** Downloads several decks as one ZIP of `.tapizdeck` archives. See the documents equivalent. */
  async downloadArchiveBulk(ids: number[]): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.post("/decks/archive/bulk", { ids }, { responseType: "blob" });
    await downloads.downloadBlob(response.data as Blob, `prezentacije-${ids.length}.zip`);
  },

  /**
   * Imports a `.tapizdeck` archive as a NEW deck in the given subject/folder. The destination is
   * passed explicitly rather than read from the file, because an archive from another installation
   * names subjects this one does not have.
   */
  importArchive: (file: File, subjectId: number, folderId?: number | null) => {
    const form = new FormData();
    form.append("file", file);
    form.append("subjectId", String(subjectId));
    if (folderId != null) form.append("folderId", String(folderId));
    return apiClient.post<DeckDto>("/decks/import", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  // --- inline images ---

  /**
   * Uploads an image (JPEG/PNG/WebP, max 5 MB) into the deck's media folder and returns its
   * storage id plus a signed URL. Only the id belongs in slide content — bytes never go into the
   * deck jsonb, which is what keeps a 30-slide deck at tens of kilobytes.
   */
  uploadImage: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<InlineImageDto>(`/decks/${id}/images`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  /** Re-signs an image URL; signed URLs expire, so call this when opening a deck. */
  getImageUrl: (id: number, fileId: string) =>
    apiClient.get<InlineImageUrlDto>(`/decks/${id}/images/${fileId}`),

  // --- lease ---
  acquireLease: (id: number, sessionId: string) =>
    apiClient.post<DeckLeaseDto>(`/decks/${id}/lease`, { sessionId }),

  refreshLease: (id: number, sessionId: string) =>
    apiClient.patch<DeckLeaseDto>(`/decks/${id}/lease`, { sessionId }),

  releaseLease: (id: number, sessionId: string) =>
    apiClient.delete(`/decks/${id}/lease`, { data: { sessionId } }),

  /**
   * Short-lived Ably token scoped to this deck's presence channel.
   *
   * Returned verbatim from Ably and handed straight to its SDK; the API key never reaches the
   * browser. Callers re-request on expiry rather than caching.
   */
  realtimeToken: (id: number) =>
    apiClient.post<RealtimeTokenDto>(`/decks/${id}/realtime-token`),

  // --- shares ---
  getShares: (id: number) =>
    apiClient.get<DeckShareListItem[]>(`/decks/${id}/shares`),

  share: (id: number, assistantId: number, permission: DeckSharePermission) =>
    apiClient.post(`/decks/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/decks/${id}/shares/${assistantId}`),
};

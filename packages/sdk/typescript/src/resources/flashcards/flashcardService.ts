import { flashcardsApi } from "../../client/generatedApi";

export interface FlashcardSet {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  studentId: number;
  cardCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Flashcard {
  id: number;
  setId: number;
  question: string;
  answer: string;
  position: number;
  createdAt: string;
}

export interface CreateFlashcardSetPayload {
  name: string;
  subjectId: number;
}

export type UpdateFlashcardSetPayload = Partial<Pick<CreateFlashcardSetPayload, "name">>;

export interface CreateFlashcardPayload {
  question: string;
  answer: string;
}

export type UpdateFlashcardPayload = Partial<CreateFlashcardPayload>;

export interface FlashcardShareLink {
  token: string;
  expiresAt: string | null;
}

export interface PublicFlashcardSet {
  name: string;
  subjectName: string;
  cards: { id: number; question: string; answer: string }[];
}

/**
 * Delegates to the generated `FlashcardsApi` client (`client/generatedApi.ts`). Methods return
 * the raw `AxiosResponse` promise (not unwrapped) — consumers call `.then(r => r.data)`
 * themselves, matching every other resource facade (see `examService.ts`).
 */
export const flashcardService = {
  listSets: () => flashcardsApi.flashcardSetList(),
  createSet: (payload: CreateFlashcardSetPayload) => flashcardsApi.flashcardSetCreate(payload),
  updateSet: (setId: number, payload: UpdateFlashcardSetPayload) => flashcardsApi.flashcardSetUpdate(setId, payload),
  deleteSet: (setId: number) => flashcardsApi.flashcardSetDelete(setId),

  listCards: (setId: number) => flashcardsApi.flashcardList(setId),
  addCard: (setId: number, payload: CreateFlashcardPayload) => flashcardsApi.flashcardCreate(setId, payload),
  updateCard: (setId: number, cardId: number, payload: UpdateFlashcardPayload) =>
    flashcardsApi.flashcardUpdate(setId, cardId, payload),
  deleteCard: (setId: number, cardId: number) => flashcardsApi.flashcardDelete(setId, cardId),

  getShareLink: (setId: number) => flashcardsApi.flashcardShareLinkGet(setId),
  createShareLink: (setId: number, expiresAt?: string | null) =>
    flashcardsApi.flashcardShareLinkCreate(setId, { expiresAt }),
  revokeShareLink: (setId: number) => flashcardsApi.flashcardShareLinkRevoke(setId),

  /** No-auth public read of a shared set via its share token. */
  getPublicSet: (token: string) => flashcardsApi.publicFlashcardSetGet(token),
};

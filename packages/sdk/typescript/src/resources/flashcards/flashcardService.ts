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

// ── Published (assistant-curated) sets ───────────────────────────────────────

/** A published set as its owning assistant sees it. `publishedAt: null` means still a draft. */
export interface PublishedFlashcardSet {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  assistantId: number;
  cardCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A published set as an enrolled student sees it. Deliberately has no `assistantId`, and
 * `publishedAt` is non-nullable — a student is only ever shown published sets.
 */
export interface StudentPublishedFlashcardSet {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  cardCount: number;
  publishedAt: string;
}

export interface PublishedFlashcard {
  id: number;
  setId: number;
  question: string;
  answer: string;
  position: number;
}

/** Note the absence of any owner field: the publishing assistant comes from the access token. */
export interface PublishFromBankPayload {
  name: string;
  subjectId: number;
  questionIds: number[];
}

/** Mirrors `MAX_PUBLISHED_QUESTIONS` in the API's `PublishedFlashcardService`. */
export const MAX_PUBLISHED_FLASHCARD_QUESTIONS = 200;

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

/**
 * Assistant-curated flashcards published to a subject's students.
 *
 * Split from `flashcardService` rather than merged into it because the two address different
 * resources with different roles: `flashcardService` is a student's own private sets, this is
 * the assistant-owned published ones. Keeping them apart makes it obvious at the call site
 * which surface a component is touching.
 */
export const publishedFlashcardService = {
  // Assistant surface.
  /** Every set the calling assistant owns, drafts included. */
  listMySets: () => flashcardsApi.publishedFlashcardSetList(),
  /** Publishes selected bank questions as a new DRAFT set; call `setPublished` to release it. */
  publishFromBank: (bankId: number, payload: PublishFromBankPayload) =>
    flashcardsApi.publishedFlashcardSetCreate(bankId, payload),
  listCards: (setId: number) => flashcardsApi.publishedFlashcardSetCards(setId),
  /** `published: false` retracts the set from students immediately. */
  setPublished: (setId: number, published: boolean) =>
    flashcardsApi.publishedFlashcardSetPublish(setId, { published }),
  deleteSet: (setId: number) => flashcardsApi.publishedFlashcardSetDelete(setId),

  // Student surface (read-only).
  listForSubject: (subjectId: number) => flashcardsApi.studentPublishedFlashcardSetList(subjectId),
  listCardsAsStudent: (setId: number) => flashcardsApi.studentPublishedFlashcardCards(setId),
};

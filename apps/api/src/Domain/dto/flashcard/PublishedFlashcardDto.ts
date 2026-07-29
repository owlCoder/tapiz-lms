/**
 * Assistant-curated flashcard sets pushed to a subject's students (proposal #54).
 *
 * Kept separate from `FlashcardDto`'s student-owned shapes on purpose: these two families
 * are never interchangeable, and giving them one type would invite a route to hand a
 * student-owned set to an assistant-owned code path.
 */

/** A published set as its owning assistant sees it, including drafts. */
export interface PublishedFlashcardSetDto {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  assistantId: number;
  cardCount: number;
  /** NULL while the set is still a draft and therefore invisible to students. */
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A published set as an enrolled student sees it. `assistantId` is deliberately absent —
 * students have no use for it and it is not theirs to know.
 */
export interface StudentPublishedFlashcardSetDto {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  cardCount: number;
  publishedAt: Date;
}

export interface PublishedFlashcardDto {
  id: number;
  setId: number;
  question: string;
  answer: string;
  position: number;
}

/** One snapshotted card, as produced from a bank question at publish time. */
export interface PublishedFlashcardInput {
  question: string;
  answer: string;
}

export interface PublishFromBankDto {
  name: string;
  subjectId: number;
  questionIds: number[];
}

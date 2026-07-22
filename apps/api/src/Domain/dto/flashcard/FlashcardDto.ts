export interface FlashcardSetDto {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  subjectAcademicYear: string;
  studentId: number;
  cardCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface FlashcardDto {
  id: number;
  setId: number;
  question: string;
  answer: string;
  position: number;
  createdAt: Date;
}

export interface CreateFlashcardSetDto {
  name: string;
  subjectId: number;
}

export interface UpdateFlashcardSetDto {
  name?: string;
}

export interface CreateFlashcardDto {
  question: string;
  answer: string;
}

export interface UpdateFlashcardDto {
  question?: string;
  answer?: string;
}

export interface FlashcardShareLinkDto {
  token: string;
  expiresAt: Date | null;
}

/** Read-only shape served to anonymous/other-student visitors via a share token. */
export interface PublicFlashcardSetDto {
  name: string;
  subjectName: string;
  cards: { id: number; question: string; answer: string }[];
}

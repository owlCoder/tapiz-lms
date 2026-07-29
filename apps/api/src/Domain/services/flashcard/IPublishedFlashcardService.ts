import type { Result } from "../../../shared/result";
import type {
  PublishFromBankDto,
  PublishedFlashcardDto,
  PublishedFlashcardSetDto,
  StudentPublishedFlashcardSetDto,
} from "../../dto/flashcard/PublishedFlashcardDto";

/**
 * Assistant-curated flashcards published to a subject's students (proposal #54).
 *
 * Every method takes the caller's id as its FIRST argument and that id always comes from the
 * JWT `sub` at the route, never from a request body. The `assistantId`/`studentId` split in
 * these signatures is the whole authorization model: assistant methods gate on ownership of
 * the set plus access to the subject, student methods gate on enrollment plus published-ness.
 */
export interface IPublishedFlashcardService {
  // ── Assistant surface ──────────────────────────────────────────────────────
  listMySets(assistantId: number): Promise<Result<PublishedFlashcardSetDto[]>>;
  publishFromBank(assistantId: number, bankId: number, dto: PublishFromBankDto): Promise<Result<PublishedFlashcardSetDto>>;
  setPublished(assistantId: number, setId: number, published: boolean): Promise<Result<PublishedFlashcardSetDto>>;
  deleteSet(assistantId: number, setId: number): Promise<Result<void>>;
  listCardsAsAssistant(assistantId: number, setId: number): Promise<Result<PublishedFlashcardDto[]>>;

  // ── Student surface (read-only by construction) ────────────────────────────
  listForSubject(studentId: number, subjectId: number): Promise<Result<StudentPublishedFlashcardSetDto[]>>;
  listCardsAsStudent(studentId: number, setId: number): Promise<Result<PublishedFlashcardDto[]>>;
}

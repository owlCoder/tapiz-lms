import type { Result } from "../../../shared/result";
import type {
  PublishedFlashcardDto,
  PublishedFlashcardInput,
  PublishedFlashcardSetDto,
  StudentPublishedFlashcardSetDto,
} from "../../dto/flashcard/PublishedFlashcardDto";

export interface IPublishedFlashcardSetRepository {
  /** Every set owned by this assistant, drafts included. */
  listByAssistant(assistantId: number): Promise<Result<PublishedFlashcardSetDto[]>>;

  /** Published (non-draft) sets for one subject. Enrollment is checked by the service. */
  listPublishedBySubject(subjectId: number): Promise<Result<StudentPublishedFlashcardSetDto[]>>;

  findById(setId: number): Promise<Result<PublishedFlashcardSetDto | null>>;

  /** Resolves the owning assistant and subject of a set in one read, for the service's gates. */
  findOwnership(setId: number): Promise<Result<{ assistantId: number; subjectId: number; publishedAt: Date | null } | null>>;

  /**
   * Creates the set and bulk-inserts every card in one INSERT. Cards are snapshotted text,
   * so there is nothing to fan out per question.
   */
  createWithCards(
    assistantId: number,
    subjectId: number,
    name: string,
    cards: PublishedFlashcardInput[],
  ): Promise<Result<PublishedFlashcardSetDto>>;

  setPublished(setId: number, publishedAt: Date | null): Promise<Result<PublishedFlashcardSetDto>>;

  delete(setId: number): Promise<Result<void>>;

  listCards(setId: number): Promise<Result<PublishedFlashcardDto[]>>;
}

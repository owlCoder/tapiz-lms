import type { Result } from "../../../shared/result";
import type {
  CreateFlashcardDto,
  CreateFlashcardSetDto,
  FlashcardDto,
  FlashcardSetDto,
  FlashcardShareLinkDto,
  PublicFlashcardSetDto,
  UpdateFlashcardDto,
  UpdateFlashcardSetDto,
} from "../../dto/flashcard/FlashcardDto";

export interface IFlashcardService {
  listMySets(studentId: number): Promise<Result<FlashcardSetDto[]>>;
  createSet(studentId: number, dto: CreateFlashcardSetDto): Promise<Result<FlashcardSetDto>>;
  updateSet(studentId: number, setId: number, dto: UpdateFlashcardSetDto): Promise<Result<FlashcardSetDto>>;
  deleteSet(studentId: number, setId: number): Promise<Result<void>>;

  listCards(studentId: number, setId: number): Promise<Result<FlashcardDto[]>>;
  addCard(studentId: number, setId: number, dto: CreateFlashcardDto): Promise<Result<FlashcardDto>>;
  updateCard(studentId: number, setId: number, cardId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>>;
  deleteCard(studentId: number, setId: number, cardId: number): Promise<Result<void>>;

  createShareLink(studentId: number, setId: number, expiresAt: Date | null): Promise<Result<FlashcardShareLinkDto>>;
  getShareLink(studentId: number, setId: number): Promise<Result<FlashcardShareLinkDto | null>>;
  revokeShareLink(studentId: number, setId: number): Promise<Result<void>>;

  /** No auth — resolves a public share token to a read-only set view. */
  getPublicSet(token: string): Promise<Result<PublicFlashcardSetDto>>;
}

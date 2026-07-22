import type { Result } from "../../../shared/result";
import type { CreateFlashcardSetDto, FlashcardSetDto, UpdateFlashcardSetDto } from "../../dto/flashcard/FlashcardDto";

export interface IFlashcardSetRepository {
  listByStudent(studentId: number): Promise<Result<FlashcardSetDto[]>>;
  findById(id: number): Promise<Result<FlashcardSetDto | null>>;
  isOwner(setId: number, studentId: number): Promise<Result<boolean>>;
  create(studentId: number, dto: CreateFlashcardSetDto): Promise<Result<FlashcardSetDto>>;
  update(setId: number, dto: UpdateFlashcardSetDto): Promise<Result<FlashcardSetDto>>;
  delete(setId: number): Promise<Result<void>>;
}

import type { Result } from "../../../shared/result";
import type { CreateFlashcardDto, FlashcardDto, UpdateFlashcardDto } from "../../dto/flashcard/FlashcardDto";

export interface IFlashcardRepository {
  listBySet(setId: number): Promise<Result<FlashcardDto[]>>;
  add(setId: number, dto: CreateFlashcardDto): Promise<Result<FlashcardDto>>;
  update(cardId: number, setId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>>;
  delete(cardId: number, setId: number): Promise<Result<boolean>>;
}

import type { Result } from "../../../shared/result";
import type { FlashcardSetPublicToken } from "../../models/FlashcardSetPublicToken";

export interface IFlashcardPublicTokenRepository {
  upsert(setId: number, expiresAt: Date | null): Promise<Result<FlashcardSetPublicToken>>;
  findBySetId(setId: number): Promise<Result<FlashcardSetPublicToken | null>>;
  findByToken(token: string): Promise<Result<FlashcardSetPublicToken | null>>;
  deleteBySetId(setId: number): Promise<Result<void>>;
}

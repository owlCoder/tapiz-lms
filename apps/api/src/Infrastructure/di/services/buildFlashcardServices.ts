import { FlashcardService } from "../../../Application/services/flashcard/FlashcardService";
import type { IFlashcardService } from "../../../Domain/services/flashcard/IFlashcardService";
import type { AppRepositories } from "../repositories";

export function buildFlashcardServices(r: AppRepositories): { flashcardService: IFlashcardService } {
  return {
    flashcardService: new FlashcardService(r.flashcardSetRepo, r.flashcardRepo, r.flashcardPublicTokenRepo, r.enrollmentChecker),
  };
}

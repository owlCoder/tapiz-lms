import { FlashcardService } from "../../../Application/services/flashcard/FlashcardService";
import { PublishedFlashcardService } from "../../../Application/services/flashcard/PublishedFlashcardService";
import type { IFlashcardService } from "../../../Domain/services/flashcard/IFlashcardService";
import type { IPublishedFlashcardService } from "../../../Domain/services/flashcard/IPublishedFlashcardService";
import type { AppRepositories } from "../repositories";

export function buildFlashcardServices(r: AppRepositories): {
  flashcardService: IFlashcardService;
  publishedFlashcardService: IPublishedFlashcardService;
} {
  return {
    flashcardService: new FlashcardService(r.flashcardSetRepo, r.flashcardRepo, r.flashcardPublicTokenRepo, r.enrollmentChecker),
    publishedFlashcardService: new PublishedFlashcardService(
      r.publishedFlashcardSetRepo,
      // Bank ownership and question reads come from the knowledge repos: publishing must make
      // exactly the same ownership check `QuestionBankService` makes before exposing answers.
      r.questionBankRepo,
      r.questionRepo,
      r.subjectAssistantRepo,
      r.enrollmentChecker,
    ),
  };
}

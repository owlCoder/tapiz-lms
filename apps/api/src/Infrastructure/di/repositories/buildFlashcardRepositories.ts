import type { Db } from "../../db/index";
import { FlashcardSetRepository } from "../../repositories/flashcard/FlashcardSetRepository";
import { FlashcardRepository } from "../../repositories/flashcard/FlashcardRepository";
import { FlashcardPublicTokenRepository } from "../../repositories/flashcard/FlashcardPublicTokenRepository";
import { PublishedFlashcardSetRepository } from "../../repositories/flashcard/PublishedFlashcardSetRepository";
import type { AppRepositories } from "../repositories";

export function buildFlashcardRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "flashcardSetRepo" | "flashcardRepo" | "flashcardPublicTokenRepo" | "publishedFlashcardSetRepo"> {
  return {
    flashcardSetRepo: new FlashcardSetRepository(repoDb("FlashcardSetRepository")),
    flashcardRepo: new FlashcardRepository(repoDb("FlashcardRepository")),
    flashcardPublicTokenRepo: new FlashcardPublicTokenRepository(repoDb("FlashcardPublicTokenRepository")),
    publishedFlashcardSetRepo: new PublishedFlashcardSetRepository(repoDb("PublishedFlashcardSetRepository")),
  };
}

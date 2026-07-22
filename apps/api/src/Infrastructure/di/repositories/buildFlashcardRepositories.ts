import type { Db } from "../../db/index";
import { FlashcardSetRepository } from "../../repositories/flashcard/FlashcardSetRepository";
import { FlashcardRepository } from "../../repositories/flashcard/FlashcardRepository";
import { FlashcardPublicTokenRepository } from "../../repositories/flashcard/FlashcardPublicTokenRepository";
import type { AppRepositories } from "../repositories";

export function buildFlashcardRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "flashcardSetRepo" | "flashcardRepo" | "flashcardPublicTokenRepo"> {
  return {
    flashcardSetRepo: new FlashcardSetRepository(repoDb("FlashcardSetRepository")),
    flashcardRepo: new FlashcardRepository(repoDb("FlashcardRepository")),
    flashcardPublicTokenRepo: new FlashcardPublicTokenRepository(repoDb("FlashcardPublicTokenRepository")),
  };
}

import type { Db } from "../../db/index";
import { DeckRepository } from "../../repositories/decks/DeckRepository";
import { DeckFolderRepository } from "../../repositories/decks/DeckFolderRepository";
import type { AppRepositories } from "../repositories";

export function buildDeckRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "deckRepo" | "deckFolderRepo"> {
  return {
    deckRepo: new DeckRepository(repoDb("DeckRepository")),
    deckFolderRepo: new DeckFolderRepository(repoDb("DeckFolderRepository")),
  };
}

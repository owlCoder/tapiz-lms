import { DeckService } from "../../../Application/services/decks/DeckService";
import { DeckFolderService } from "../../../Application/services/decks/DeckFolderService";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildDeckServices(
  r: AppRepositories,
): Pick<AppServices, "deckService" | "deckFolderService"> {
  return {
    deckService: new DeckService(r.deckRepo, r.deckFolderRepo, r.subjectAssistantRepo),
    deckFolderService: new DeckFolderService(r.deckFolderRepo, r.subjectAssistantRepo),
  };
}

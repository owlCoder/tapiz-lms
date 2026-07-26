import { DeckService } from "../../../Application/services/decks/DeckService";
import { DeckFolderService } from "../../../Application/services/decks/DeckFolderService";
import { DeckPdfClient } from "../../../Application/services/decks/DeckPdfClient";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildDeckServices(
  r: AppRepositories,
): Pick<AppServices, "deckService" | "deckFolderService" | "deckPdfClient"> {
  return {
    deckService: new DeckService(r.deckRepo, r.deckFolderRepo, r.subjectAssistantRepo),
    deckFolderService: new DeckFolderService(r.deckFolderRepo, r.subjectAssistantRepo),
    // Stateless HTTP client — built inline here for the same reason `timetablePdfClient` is:
    // it holds only config, so it needs no DI lifecycle of its own.
    deckPdfClient: new DeckPdfClient({
      baseUrl: process.env.PDF_SERVICE_URL ?? "",
      secret: process.env.PDF_SERVICE_SECRET ?? "",
    }),
  };
}

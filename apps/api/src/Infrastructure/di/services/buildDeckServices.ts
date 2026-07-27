import { DeckService } from "../../../Application/services/decks/DeckService";
import { DeckFolderService } from "../../../Application/services/decks/DeckFolderService";
import { DeckPdfClient } from "../../../Application/services/decks/DeckPdfClient";
import { InlineImageService } from "../../../Application/services/media/InlineImageService";
import { TapizTransferService } from "../../../Application/services/transfer/TapizTransferService";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildDeckServices(
  r: AppRepositories,
  logger: ILogger,
  storage: IFileStorageProvider,
  scopeResolver: SubjectScopeResolver,
): Pick<AppServices, "deckService" | "deckFolderService" | "deckPdfClient" | "inlineImageService" | "tapizTransferService"> {
  // Domain-agnostic on purpose: Decks and Docs share one copy of the inline-image rules.
  const inlineImageService = new InlineImageService(storage, scopeResolver, logger);
  return {
    deckService: new DeckService(r.deckRepo, r.deckFolderRepo, r.subjectAssistantRepo),
    deckFolderService: new DeckFolderService(r.deckFolderRepo, r.subjectAssistantRepo),
    inlineImageService,
    /*
     * Built here alongside the image service it depends on, and shared by both domains for the same
     * reason: one archive reader/writer serves `.tapizdoc` and `.tapizdeck`.
     */
    tapizTransferService: new TapizTransferService(inlineImageService, logger),
    // Stateless HTTP client — built inline here for the same reason `timetablePdfClient` is:
    // it holds only config, so it needs no DI lifecycle of its own.
    deckPdfClient: new DeckPdfClient({
      baseUrl: process.env.PDF_SERVICE_URL ?? "",
      secret: process.env.PDF_SERVICE_SECRET ?? "",
    }),
  };
}

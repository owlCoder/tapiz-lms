export { SlidesWorkspace, SlideCanvas, PresentationMode } from "./components";
export {
  useDeckTree, useDeckTreeMutations, useDeck, useDeckLease, useDeckAutosave,
} from "./hooks";
export { deckService, deckFolderService } from "@tapizlabs/sdk/decks";
export type {
  DeckDto, DeckNodeDto, DeckPermission, DeckSharePermission,
  DeckFolderNodeDto, DeckTreeDto, DeckLeaseDto,
  DeckContent, DeckConfig, Slide, SlideElement,
} from "./models";

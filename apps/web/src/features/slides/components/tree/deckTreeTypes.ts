import type { DeckFolderNodeDto, DeckNodeDto } from "../../models";

/**
 * Callbacks the deck tree renders its rows against. Every entry is optional except selection, so
 * the same tree renders both the owned bucket (full action set) and the shared bucket (open only).
 */
export interface DeckTreeActions {
  onSelect: (deckId: number) => void;
  onCreateDeckInFolder?: (folder: DeckFolderNodeDto) => void;
  onRenameDeck?: (deck: DeckNodeDto) => void;
  onShareDeck?: (deck: DeckNodeDto) => void;
  onDuplicateDeck?: (deck: DeckNodeDto) => void;
  onDeleteDeck?: (deck: DeckNodeDto) => void;
  onMoveDeck?: (deck: DeckNodeDto, targetFolder: DeckFolderNodeDto) => void;
  onMoveDeckToRoot?: (deck: DeckNodeDto) => void;
  onMoveFolder?: (folder: DeckFolderNodeDto, targetFolder: DeckFolderNodeDto | null) => void;
  onRenameFolder?: (folder: DeckFolderNodeDto) => void;
  onDeleteFolder?: (folder: DeckFolderNodeDto) => void;
  onCreateFolderInFolder?: (folder: DeckFolderNodeDto) => void;
}

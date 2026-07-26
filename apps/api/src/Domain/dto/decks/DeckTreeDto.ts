import type { DeckFolderNodeDto } from "./DeckFolderDto";
import type { DeckNodeDto } from "./DeckDto";

/** Subject deck tree, split into the caller's own items and items shared with them. */
export interface DeckTreeDto {
  subjectId: number;
  mine: {
    folders: DeckFolderNodeDto[];
    decks: DeckNodeDto[];
  };
  shared: {
    folders: DeckFolderNodeDto[];
    decks: DeckNodeDto[];
  };
}

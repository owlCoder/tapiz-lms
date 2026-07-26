import type { DeckFolderNodeDto } from "./DeckFolderDto";
import type { DeckNodeDto } from "./DeckDto";

export interface DeckTreeBucket {
  folders: DeckFolderNodeDto[];
  decks: DeckNodeDto[];
}

export interface DeckTreeDto {
  subjectId: number;
  mine: DeckTreeBucket;
  shared: DeckTreeBucket;
}

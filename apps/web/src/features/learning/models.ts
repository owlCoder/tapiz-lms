import type { ContentCollection } from "@stative/sdk/content-library";
import type { FlashcardSet, PublishedFlashcardSet } from "@stative/sdk/flashcards";

/** Everything a student can study from, as one list. */
export type LearningItem =
  | { kind: "own"; key: string; title: string; set: FlashcardSet }
  | { kind: "teacher"; key: string; title: string; set: Pick<PublishedFlashcardSet, "id" | "name" | "cardCount" | "subjectName"> }
  | { kind: "collection"; key: string; title: string; collection: ContentCollection };

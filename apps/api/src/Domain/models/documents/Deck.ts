import type { DeckContent, DeckConfig } from "../../dto/decks/DeckContent";

export class Deck {
  id!: number;
  title!: string;
  subject_id!: number;
  folder_id!: number | null;
  owner_assistant_id!: number;
  slides!: DeckContent;
  deck_config!: DeckConfig;
  sort_order!: number;
  editing_session_id!: string | null;
  editing_by_assistant_id!: number | null;
  editing_expires_at!: Date | null;
  /** Non-null while the owner has frozen the deck; blocks every content mutation. */
  locked_at!: Date | null;
  locked_by_assistant_id!: number | null;
  createdAt!: Date;
  updatedAt!: Date;
}

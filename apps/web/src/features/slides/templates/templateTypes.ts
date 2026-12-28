import type { DeckFontId } from "./deckFonts";

export type DeckTemplateCategory =
  | "Istaknuto"
  | "Obrazovanje"
  | "Minimalno"
  | "Kreativno"
  | "Poslovno"
  | "Tehnologija";

export interface DeckTemplate {
  id: string;
  name: string;
  category: DeckTemplateCategory;
  description: string;
  fontFamily: DeckFontId;
  palette: {
    background: string;
    surface: string;
    soft: string;
    ink: string;
    muted: string;
    accent: string;
    secondary: string;
  };
  featured?: boolean;
}

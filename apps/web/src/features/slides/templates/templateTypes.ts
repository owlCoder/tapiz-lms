import type { DeckFontId } from "./deckFonts";

export type DeckTemplateCategory =
  | "Istaknuto"
  | "Obrazovanje"
  | "Minimalno"
  | "Kreativno"
  | "Poslovno"
  | "Tehnologija"
  | "Urađeno";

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
  lessonStyle?: "blueprint";
  featured?: boolean;
}

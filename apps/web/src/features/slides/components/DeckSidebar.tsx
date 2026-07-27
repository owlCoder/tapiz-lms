import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { DeckBrowser } from "./DeckBrowser";
import type { DeckSection, useDecksWorkspaceManager } from "../hooks/useDecksWorkspaceManager";

interface Props {
  sections: DeckSection[];
  wm: ReturnType<typeof useDecksWorkspaceManager>;
  isLoading: boolean;
  activeDeckId: number | null;
  onSelectDeck: (deckId: number) => void;
  onRequestCreate: (subjectId: number, folderId: number | null) => void;
}

/**
 * Navigation rail for the deck workspace.
 *
 * The rail owns the brand header and edge graphic; the browsing itself is the shared finder, so Docs
 * and Decks stay one interaction model with two shells.
 */
export function DeckSidebar({
  sections, wm, isLoading, activeDeckId, onSelectDeck, onRequestCreate,
}: Props) {
  const { t } = useTranslation("slides");

  return (
    <div className="relative flex h-full w-80 shrink-0 flex-col overflow-hidden border-r border-border/60 bg-ink-200/65 2xl:w-88">
      {/* Thematic edge graphic, token-colored and pointer-transparent per the design guidelines. */}
      <Icon.Presentation
        size={112}
        aria-hidden="true"
        className="pointer-events-none absolute -right-7 -top-6 rotate-6 text-primary-300 opacity-[0.04]"
      />
      <div className="relative px-3.5 pb-2.5 pt-3.5">
        <span className="block text-2xs font-bold uppercase tracking-[0.14em] text-primary-300">
          Tapiz Decks
        </span>
        <span className="mt-0.5 block text-sm font-semibold text-txt-1">{t("list.title")}</span>
      </div>

      <DeckBrowser
        sections={sections}
        wm={wm}
        isLoading={isLoading}
        activeDeckId={activeDeckId}
        onSelectDeck={onSelectDeck}
        onRequestCreate={onRequestCreate}
      />
    </div>
  );
}

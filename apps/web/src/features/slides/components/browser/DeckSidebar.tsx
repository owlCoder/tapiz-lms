import * as Icon from "@tapizlabs/ui";
import { DeckBrowser } from "./DeckBrowser";
import type { FinderLocation } from "../../../../shared/components/browser";
import type { DeckSection, useDecksWorkspaceManager } from "../../hooks/useDecksWorkspaceManager";

interface Props {
  sections: DeckSection[];
  wm: ReturnType<typeof useDecksWorkspaceManager>;
  isLoading: boolean;
  activeDeckId: number | null;
  onSelectDeck: (deckId: number) => void;
  onRequestCreate: (subjectId: number, folderId: number | null) => void;
  location: FinderLocation | null;
  onNavigate: (location: FinderLocation | null) => void;
}

/**
 * Navigation rail for the deck workspace.
 *
 * The rail owns the brand header and edge graphic; the browsing itself is the shared finder, so Docs
 * and Decks stay one interaction model with two shells.
 */
export function DeckSidebar({
  sections, wm, isLoading, activeDeckId, onSelectDeck, onRequestCreate, location, onNavigate,
}: Props) {
  return (
    <div className="slides-browser-pane relative flex h-full w-80 shrink-0 flex-col overflow-hidden border-r border-border/60 bg-ink-200/65 2xl:w-88">
      {/* Thematic edge graphic, token-colored and pointer-transparent per the design guidelines. */}
      <Icon.Presentation
        size={112}
        aria-hidden="true"
        className="pointer-events-none absolute -right-7 -top-6 rotate-6 text-primary-300 opacity-[0.04]"
      />
      <DeckBrowser
        sections={sections}
        wm={wm}
        isLoading={isLoading}
        activeDeckId={activeDeckId}
        onSelectDeck={onSelectDeck}
        onRequestCreate={onRequestCreate}
        location={location}
        onNavigate={onNavigate}
      />
    </div>
  );
}

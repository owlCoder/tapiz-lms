import { createPortal } from "react-dom";
import { DECK_CANVAS_WIDTH, DECK_CANVAS_HEIGHT, type Slide } from "../../models";
import { SlideCanvas } from "./SlideCanvas";
import "./slidePrint.css";

interface DeckPrintLayerProps {
  slides: Slide[];
}

/**
 * Renders every slide at once, off-screen, purely so `window.print()` has something to paginate.
 * The live editor only ever mounts the currently-active slide (`SlidesWorkspace` passes just
 * `editor.activeSlide` to its single `SlideCanvas`) — this is the "render all slides" pass Decks
 * needs that Docs never did, since Docs is one continuous flow rather than a slide deck.
 *
 * Each `SlideCanvas` renders `editable={false}` (no selection/drag chrome) at `zoom={1}` (native
 * DECK_CANVAS_WIDTH x DECK_CANVAS_HEIGHT — the same 1:1 mapping the component's own comment already
 * promises for PDF export), so this reuses the exact same background/element rendering the editor
 * and `PresentationMode` already use rather than a third hand-rolled render path.
 *
 * Portaled directly onto `document.body` rather than rendered in place inside `SlidesWorkspace`'s
 * own layout tree, so `html2canvas-pro` (see `exportDeckPdf.ts`) captures each `.tapiz-deck-print-page`
 * free of the editor pane's own transforms/scroll/clipping ancestry.
 */
export function DeckPrintLayer({ slides }: DeckPrintLayerProps) {
  return createPortal(
    <div className="tapiz-deck-print-layer" aria-hidden="true">
      {slides.map((slide) => (
        <div
          key={slide.id}
          className="tapiz-deck-print-page"
          style={{ width: DECK_CANVAS_WIDTH, height: DECK_CANVAS_HEIGHT }}
        >
          <SlideCanvas slide={slide} selectedId={null} editable={false} zoom={1} onSelect={() => {}} onChange={() => {}} onCommit={() => {}} />
        </div>
      ))}
    </div>,
    document.body,
  );
}

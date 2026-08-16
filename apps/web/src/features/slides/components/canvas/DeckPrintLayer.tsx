import { createPortal } from "react-dom";
import type { Slide } from "../../models";
import {
  type DeckImageResolver,
  useDeckImageResolverContext,
} from "./DeckImageContext";
import "./slidePrint.css";

interface DeckPrintLayerProps {
  slides: Slide[];
}

/**
 * Lightweight descriptor consumed by `exportDeckPdf`.
 *
 * The slide object and image resolver live on DOM properties rather than data attributes: serialising
 * an entire deck into attributes only to parse it again would create another large string copy. The
 * descriptor itself has no slide DOM below it, so keeping 50+ descriptors mounted is effectively
 * free compared with the old implementation which mounted 50 full 1920x1080 `SlideCanvas` trees.
 */
export interface DeckPrintPageElement extends HTMLDivElement {
  __tapizSlide?: Slide;
  __tapizResolveImageUrl?: DeckImageResolver;
}

/**
 * Registers the slides that are available for PDF export without rendering them.
 *
 * The previous print layer permanently portaled every slide as a full `SlideCanvas` off-screen. That
 * meant Chrome kept the whole deck's DOM/images/layout alive, and every html2canvas capture cloned a
 * document containing all of those hidden slides again. Large decks therefore paid the memory cost
 * twice before a single PDF page had even been encoded.
 *
 * Export now renders exactly one descriptor's slide into a temporary isolated root, captures it,
 * releases the canvas, then proceeds to the next descriptor. The workspace API stays unchanged: the
 * export hook still queries `.tapiz-deck-print-page`, but those nodes are now tiny metadata handles.
 */
export function DeckPrintLayer({ slides }: DeckPrintLayerProps) {
  const resolveImageUrl = useDeckImageResolverContext();

  return createPortal(
    <div className="tapiz-deck-print-layer" aria-hidden="true">
      {slides.map((slide) => (
        <div
          key={slide.id}
          className="tapiz-deck-print-page"
          ref={(node) => {
            if (!node) return;
            const descriptor = node as DeckPrintPageElement;
            descriptor.__tapizSlide = slide;
            descriptor.__tapizResolveImageUrl = resolveImageUrl;
          }}
        />
      ))}
    </div>,
    document.body,
  );
}

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { deckService } from "@tapizlabs/sdk/decks";
import { Presentation } from "@tapizlabs/ui";
import { useInView } from "../../../../shared/hooks/useInView";
import { createConcurrencyLimiter } from "../../../../utils/concurrency";
import { useDeckImageResolver, useDeckImages } from "../../hooks";
import type { DeckDto } from "../../models";
import { DeckImageProvider } from "../canvas/DeckImageContext";
import { SlideThumb } from "../canvas/SlideThumb";

/* A gallery asks for many decks at once; three at a time keeps the rest of the app responsive. */
const limit = createConcurrencyLimiter(3);

/** The first slide of a deck, fetched only once the card scrolls into view. */
export function DeckPreview({ deckId, updatedAt }: { deckId: number; updatedAt: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const seen = useInView(box);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const size = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    size.observe(element);
    return () => size.disconnect();
  }, []);

  const { data: deck } = useQuery({
    // Keyed by the change time too, so an edited deck gets a fresh picture.
    queryKey: ["decks", "preview", deckId, updatedAt],
    queryFn: () => limit(() => deckService.get(deckId).then((response) => response.data as DeckDto)),
    enabled: seen,
    staleTime: 5 * 60 * 1000,
  });
  const slide = deck?.slides.slides[0];
  const images = useDeckImages(deckId, deck?.slides);
  const resolve = useDeckImageResolver(images);

  return (
    <div ref={box} className="aspect-video w-full overflow-hidden bg-(--tapiz-bg-surface-muted)">
      {slide && width > 0 ? (
        <DeckImageProvider value={resolve}><SlideThumb slide={slide} width={width} /></DeckImageProvider>
      ) : (
        <span className="grid h-full place-items-center text-txt-4"><Presentation size={28} aria-hidden /></span>
      )}
    </div>
  );
}

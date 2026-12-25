import { useCallback, useEffect } from "react";
import { deckService } from "@tapizlabs/sdk/decks";
import { useInlineImages, type UseInlineImagesResult } from "../../../shared/hooks/useInlineImages";
import type { DeckContent } from "../models";

/**
 * Collects every image file id in a deck: slide elements plus slide and deck backgrounds. Used to
 * resolve all URLs when a deck opens, so slides render complete instead of filling in as the user
 * clicks through them.
 */
export function collectDeckImageFileIds(content: DeckContent | undefined): string[] {
  const ids: string[] = [];
  for (const slide of content?.slides ?? []) {
    if (slide.background?.type === "image") ids.push(slide.background.fileId);
    for (const element of slide.elements ?? []) {
      if (element.type === "image") ids.push(element.fileId);
    }
  }
  return ids;
}

/**
 * Deck-scoped inline image upload and URL resolution.
 *
 * Wraps the shared `useInlineImages` (same caching, dedup and validation as Tapiz Docs) with the
 * deck endpoints, and keeps URLs resolved as slides change — pasting or duplicating a slide can
 * introduce ids that were never uploaded in this session.
 */
export function useDeckImages(
  deckId: number | null,
  content: DeckContent | undefined,
): UseInlineImagesResult {
  const images = useInlineImages({
    upload: (file) => {
      if (deckId === null) return Promise.reject(new Error("No deck open"));
      return deckService.uploadImage(deckId, file).then((r) => r.data);
    },
    resolveUrl: (fileId) => {
      if (deckId === null) return Promise.reject(new Error("No deck open"));
      return deckService.getImageUrl(deckId, fileId).then((r) => r.data.url);
    },
  });

  const { ensureResolved } = images;
  useEffect(() => {
    if (deckId === null) return;
    const ids = collectDeckImageFileIds(content);
    if (ids.length) ensureResolved(ids);
  }, [deckId, content, ensureResolved]);

  return images;
}

/** Stable resolver identity for the context provider, so consumers re-render only on URL changes. */
export function useDeckImageResolver(images: UseInlineImagesResult): (fileId: string) => string | undefined {
  const { urlFor } = images;
  return useCallback((fileId: string) => urlFor(fileId), [urlFor]);
}

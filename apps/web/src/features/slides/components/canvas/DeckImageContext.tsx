import { createContext, useContext } from "react";

/** Resolves a storage file id to a signed URL, or undefined while it is still being resolved. */
export type DeckImageResolver = (fileId: string) => string | undefined;

/**
 * Supplies image URLs to `SlideElementView` wherever it renders.
 *
 * A context rather than a prop because that component is reached from three places (editor canvas,
 * slide sorter thumbnails, presentation mode) through several intermediate components. Threading a
 * resolver prop through all of them would touch every layer for something only the leaf needs.
 *
 * The default returns undefined, so a renderer with no provider shows the placeholder instead of
 * crashing — which is what keeps thumbnails and previews safe by default.
 */
const DeckImageContext = createContext<DeckImageResolver>(() => undefined);

export const DeckImageProvider = DeckImageContext.Provider;

export function useDeckImageUrl(fileId: string): string | undefined {
  return useContext(DeckImageContext)(fileId);
}

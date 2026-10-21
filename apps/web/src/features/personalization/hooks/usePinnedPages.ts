import { useCallback } from "react";
import { usePersonalization } from "./usePersonalization";

/** Upper bound keeps the pinned block short enough to stay above the regular menu. */
export const MAX_PINNED_PAGES = 6;

const NO_PINS: string[] = [];

/** Pages the user pinned to the top of the menu, stored as route paths in pin order. */
export function usePinnedPages() {
  const { value, save } = usePersonalization();
  const pins = value.pinnedPages ?? NO_PINS;

  const isPinned = useCallback((to: string) => pins.includes(to), [pins]);

  const toggle = useCallback((to: string) => {
    if (pins.includes(to)) save({ pinnedPages: pins.filter((pin) => pin !== to) });
    else if (pins.length < MAX_PINNED_PAGES) save({ pinnedPages: [...pins, to] });
  }, [pins, save]);

  // An empty list, not null: null would mean "never chosen" and invite the old local pins back.
  const clear = useCallback(() => save({ pinnedPages: [] }), [save]);

  return { pins, isPinned, toggle, clear, canPinMore: pins.length < MAX_PINNED_PAGES };
}

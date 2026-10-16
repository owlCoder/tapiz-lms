import { useCallback } from "react";
import { z } from "zod";
import { useUserPref } from "./useUserPref";

/** Upper bound keeps the pinned block short enough to stay above the regular menu. */
export const MAX_PINNED_PAGES = 6;

const pinsSchema = z.array(z.string().min(1).max(200)).max(20);
const NO_PINS: string[] = [];

/** Pages the user pinned to the top of the menu, stored as route paths in pin order. */
export function usePinnedPages() {
  const [pins, setPins] = useUserPref("pins", pinsSchema, NO_PINS);

  const isPinned = useCallback((to: string) => pins.includes(to), [pins]);

  const toggle = useCallback((to: string) => {
    if (pins.includes(to)) setPins(pins.filter((pin) => pin !== to));
    else if (pins.length < MAX_PINNED_PAGES) setPins([...pins, to]);
  }, [pins, setPins]);

  const clear = useCallback(() => setPins(null), [setPins]);

  return { pins, isPinned, toggle, clear, canPinMore: pins.length < MAX_PINNED_PAGES };
}

import { useLayoutEffect } from "react";
import { applyTapizSkin, clearTapizSkin } from "@tapizlabs/ui";
import { useTheme } from "./useTheme";

/**
 * Applies the chosen skin (`data-skin` on <html>) while the mounting page is
 * shown and clears it on unmount. Mounted by the app shell (UILayout) and by
 * the auth pages; the landing/public pages never mount this hook, so they
 * keep the default brand.
 */
export function useApplySkin() {
  const { skin } = useTheme();

  useLayoutEffect(() => {
    // Same guard as setTheme: swap all skin colors in one frame instead of
    // letting the design-system's per-element transitions stagger the change.
    const root = document.documentElement;
    root.classList.add("theme-switching");
    applyTapizSkin(skin);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-switching"));
    });
    return () => clearTapizSkin();
  }, [skin]);
}

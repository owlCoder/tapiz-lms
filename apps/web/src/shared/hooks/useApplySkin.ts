import { useLayoutEffect } from "react";
import { applyTapizSkin, clearTapizSkin } from "@tapizlabs/ui";
import { useTheme } from "./useTheme";

/**
 * Applies the chosen skin (`data-skin` on <html>) while the mounting page is
 * shown and clears it on unmount. Mounted by the app shell (UILayout), the
 * auth pages and the public marketing pages (landing, status, legal,
 * changelog, integration, product tour), whose accent tokens read the
 * skin's primary color while their large surfaces stay neutral.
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

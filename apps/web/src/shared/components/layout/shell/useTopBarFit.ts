import { useLayoutEffect, type RefObject } from "react";

/** How many things the bar can give up, one at a time, in the order set in shell.css. */
const STEPS = 6;

function menuFits(menu: HTMLElement): boolean {
  if (getComputedStyle(menu).display === "none") return true;
  const items = [...menu.children] as HTMLElement[];
  const gap = parseFloat(getComputedStyle(menu).columnGap) || 0;
  const needed = items.reduce((sum, item) => sum + item.offsetWidth, gap * Math.max(0, items.length - 1));
  return needed <= menu.clientWidth + 1;
}

/**
 * Keeps the menu of the top bar on one line. The bar is measured rather than guessed from the
 * window width, because the role, the language, the subject and the font size all change how
 * much room the menu needs. `data-fit` lists the steps taken.
 */
export function useTopBarFit(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar || typeof ResizeObserver === "undefined") return;

    const fit = () => {
      const menu = bar.querySelector<HTMLElement>(".app-tabs");
      for (let step = 0; step <= STEPS; step += 1) {
        bar.dataset.fit = Array.from({ length: step }, (_, index) => index + 1).join(" ");
        if (!menu || menuFits(menu)) return;
      }
    };

    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(bar);
    // The menu, the subject and the name arrive after the first paint.
    const mutation = new MutationObserver(fit);
    mutation.observe(bar, { childList: true, characterData: true, subtree: true });
    void document.fonts?.ready.then(fit);
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [ref]);
}

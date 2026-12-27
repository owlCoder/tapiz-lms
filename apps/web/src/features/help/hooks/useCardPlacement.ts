import { useLayoutEffect, useState, type RefObject } from "react";
import { placeCard } from "../models/placeCard";

/** Keeps the floating card next to its target while the page scrolls or changes size. */
export function useCardPlacement(card: RefObject<HTMLElement | null>, target: HTMLElement | null) {
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    function update() {
      const element = card.current;
      // The phone bottom bar covers the foot of the screen.
      const dock = document.querySelector<HTMLElement>(".mobile-nav-bar");
      const dockTop = dock?.offsetHeight ? dock.getBoundingClientRect().top : window.innerHeight;
      const next = element && target
        ? placeCard(target.getBoundingClientRect(), { width: element.offsetWidth, height: element.offsetHeight }, { width: window.innerWidth, bottom: dockTop })
        : null;
      setPlace((current) => (current?.top === next?.top && current?.left === next?.left ? current : next));
    }
    update();
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    if (card.current) sizes?.observe(card.current);
    if (target) sizes?.observe(target);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      sizes?.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  });

  return place;
}

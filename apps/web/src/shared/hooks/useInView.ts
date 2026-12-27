import { useEffect, useState, type RefObject } from "react";

/** True once the element has scrolled into view; where the browser cannot tell, true from the start. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const view = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    });
    view.observe(element);
    return () => view.disconnect();
  }, [ref]);

  return seen;
}

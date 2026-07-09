import { useEffect, useState } from "react";

const VISIBILITY_THRESHOLD_PX = 520;

export function useBackToTopVisibility(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > VISIBILITY_THRESHOLD_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return visible;
}

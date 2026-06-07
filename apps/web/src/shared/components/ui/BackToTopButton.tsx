import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronUp } from "@tapizlabs/ui";

const SCROLL_SELECTOR = "[data-back-to-top-scroll-root], main, [role='main']";

function getScrollRoots() {
  const roots = Array.from(document.querySelectorAll<HTMLElement>(SCROLL_SELECTOR));
  return roots.filter((root) => root.scrollHeight > root.clientHeight + 24);
}

function getCurrentScrollTop() {
  const pageTop = Math.max(window.scrollY, document.documentElement.scrollTop, document.body.scrollTop);
  const rootTop = getScrollRoots().reduce((max, root) => Math.max(max, root.scrollTop), 0);
  return Math.max(pageTop, rootTop);
}

export function BackToTopButton() {
  const { t } = useTranslation("common");
  const [visible, setVisible] = useState(false);

  const updateVisibility = useCallback(() => {
    setVisible(getCurrentScrollTop() > 360);
  }, []);

  useEffect(() => {
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true, capture: true });
    window.addEventListener("resize", updateVisibility, { passive: true });
    document.addEventListener("scroll", updateVisibility, { passive: true, capture: true });

    return () => {
      window.removeEventListener("scroll", updateVisibility, { capture: true });
      window.removeEventListener("resize", updateVisibility);
      document.removeEventListener("scroll", updateVisibility, { capture: true });
    };
  }, [updateVisibility]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
    document.body.scrollTo({ top: 0, behavior: "smooth" });
    getScrollRoots().forEach((root) => root.scrollTo({ top: 0, behavior: "smooth" }));
  };

  return (
    <button
      type="button"
      aria-label={t("backToTop", { defaultValue: "Back to top" })}
      onClick={scrollToTop}
      className={`tapiz-back-to-top ${visible ? "is-visible" : ""}`}
    >
      <ChevronUp size={13} />
    </button>
  );
}

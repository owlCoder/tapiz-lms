import { useEffect, useState } from "react";
import { ArrowRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function BackToTop() {
  const { t } = useNamespace("landing");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label={t("footer.aria.backToTop")}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`tapiz-back-to-top ${visible ? "is-visible" : ""}`}
    >
      <ArrowRight size={14} />
    </button>
  );
}

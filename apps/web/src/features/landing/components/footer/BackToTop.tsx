import { ArrowRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useBackToTopVisibility } from "../../hooks/useBackToTopVisibility";

export function BackToTop() {
  const { t } = useNamespace("landing");
  const visible = useBackToTopVisibility();

  return (
    <button
      type="button"
      aria-label={t("footer.aria.backToTop")}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`site-back-to-top ${visible ? "is-visible" : ""}`}
    >
      <ArrowRight size={14} />
    </button>
  );
}

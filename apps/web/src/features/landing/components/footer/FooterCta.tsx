import { ArrowRight, Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { FooterLink } from "./FooterLink";

/** Accent band opening the footer: the closing call to action. */
export function FooterCta() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();

  return (
    <section className="lp-footer-cta">
      <div className="lp-footer-cta-copy">
        <span className="lp-eyebrow">{t("footer.ctaKicker")}</span>
        <h2>{t("footer.ctaTitle")}</h2>
        <p>{t("footer.ctaBody")}</p>
        <div className="lp-footer-cta-actions">
          <FooterLink href={authTarget.primaryHref} className="lp-footer-cta-btn is-solid">
            {authTarget.primaryLabel}
            <ArrowRight size={15} aria-hidden="true" />
          </FooterLink>
          <FooterLink href="/product-tour" className="lp-footer-cta-btn is-ghost">
            <Play size={14} aria-hidden="true" />
            {t("navbar.productTour")}
          </FooterLink>
        </div>
      </div>

    </section>
  );
}

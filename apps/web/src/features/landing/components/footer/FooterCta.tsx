import { ArrowRight, Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { FooterLink } from "./FooterLink";

/** Accent band opening the footer: the closing call to action plus the one-account product grid. */
export function FooterCta() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const products = useEcosystemProducts();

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

      <div className="lp-footer-eco">
        <strong>{t("footer.ecoCardTitle")}</strong>
        <span>{t("footer.ecoCardBody")}</span>
        <ul className="lp-footer-eco-grid">
          {products.map((product) => (
            <li key={product.key}>
              <a href={product.url} target="_blank" rel="noopener noreferrer" aria-label={product.name} title={product.name}>
                <EcosystemLogoMark variant={product.logoVariant} size={28} tone="solid" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

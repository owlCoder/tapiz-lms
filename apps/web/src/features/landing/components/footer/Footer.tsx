import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { Brand } from "../primitives/Brand";
import { isExternalLink } from "../primitives/landingUtils";
import { FooterIllustration } from "./FooterIllustration";

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const external = isExternalLink(href);
  if (href.startsWith("#") || external) return <a href={href}>{children}</a>;
  return <Link to={href}>{children}</Link>;
}

/*
 * v7: 1:1 structural port of a Dribbble-referenced award-style footer
 * (dark panel, "More..." heading, two rotated vertical rail labels flanking
 * a two-column quick-link list, large right-side brand illustration, a
 * three-part accent-colored bottom strip, legal row) — only the palette
 * (Tapiz --lp-* tokens) and copy are swapped for the ecosystem's own
 * content. The illustration is the hand-drawn hub-and-spoke motif instead
 * of the reference's building glyph.
 */
export function Footer() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  return (
    <footer className="lp-footer">
      <div className="lp-footer-panel">
        <div className="lp-container lp-footer-top">
          <Brand />
        </div>

        <div className="lp-container lp-footer-main">
          <div className="lp-footer-main-copy">
            <h2>{t("footer.moreHeadline")}</h2>
            <p>{t("footer.moreSub")}</p>

            <div className="lp-footer-rails">
              <span className="lp-footer-rail-label">{t("footer.railQuickLinks")}</span>

              <div className="lp-footer-link-cols">
                <nav className="lp-footer-link-col">
                  <FooterLink href="#features">{t("footer.links.features")}</FooterLink>
                  <FooterLink href="#pricing">{t("footer.links.pricing")}</FooterLink>
                  <FooterLink href="#faq">{t("footer.links.faq")}</FooterLink>
                  <FooterLink href="/integration">{t("footer.links.forFaculties")}</FooterLink>
                  <FooterLink href="/changelog">{t("footer.links.changelog")}</FooterLink>
                </nav>
                <nav className="lp-footer-link-col">
                  <FooterLink href="/status">{t("footer.links.statusPage")}</FooterLink>
                  <FooterLink href="/login">{t("footer.links.login")}</FooterLink>
                  <FooterLink href="/register">{t("footer.links.register")}</FooterLink>
                  <FooterLink href="/privacy-policy">{t("footer.privacy")}</FooterLink>
                  <FooterLink href="/terms-of-service">{t("footer.terms")}</FooterLink>
                </nav>
              </div>
            </div>
          </div>

          <span className="lp-footer-rail-label lp-footer-rail-label-right">{t("footer.railContact")}</span>

          <div className="lp-footer-visual">
            <FooterIllustration />
          </div>

          <a href="mailto:hello@tapiz.app" className="lp-footer-mail-fab" aria-label={t("footer.links.contactMail")}>
            <Mail size={18} />
          </a>
        </div>

        <div className="lp-container lp-footer-strip">
          <div className="lp-footer-strip-col">
            <span className="lp-footer-strip-label">{t("footer.stripEcosystemLabel")}</span>
            <div className="lp-footer-strip-products">
              {products.map((product) => (
                <a key={product.key} href={product.url} target="_blank" rel="noopener noreferrer">
                  {product.name}
                </a>
              ))}
            </div>
          </div>

          <div className="lp-footer-strip-col lp-footer-strip-col-mid">
            <span className="lp-footer-strip-label">{t("footer.stripHubLabel")}</span>
            <p>{t("footer.stripHubBody")}</p>
          </div>

          <div className="lp-footer-strip-col lp-footer-strip-col-end">
            <span className="lp-footer-strip-label">{t("footer.stripBrandLabel")}</span>
            <Link to="/changelog">{t("footer.stripBrandCta")}</Link>
          </div>
        </div>

        <div className="lp-container lp-footer-legal">
          <span>{t("footer.copyright")}</span>
          <ul className="lp-footer-legal-links">
            <li>
              <FooterLink href="/privacy-policy">{t("footer.privacy")}</FooterLink>
            </li>
            <li>
              <FooterLink href="/terms-of-service">{t("footer.terms")}</FooterLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

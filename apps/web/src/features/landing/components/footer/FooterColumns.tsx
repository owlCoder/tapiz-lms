import { useLocation } from "react-router-dom";
import { ArrowRight, Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { Brand } from "../primitives/Brand";
import { FooterLink } from "./FooterLink";

const CONTACT_EMAIL = "admin@example.com";
const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=rs.tapizlabs.lms";

type FooterNavLink = { href: string; label: string };

/** Brand column plus the four link columns of the footer sheet. */
export function FooterColumns() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();
  const location = useLocation();
  // Section anchors only exist on the landing page; elsewhere jump there first.
  const anchor = (id: string) => `${location.pathname === "/" ? "" : "/"}#${id}`;

  const productLinks: FooterNavLink[] = [
    { href: anchor("features"), label: t("footer.links.features") },
    { href: anchor("suite"), label: t("footer.links.suite") },
    { href: "/product-tour", label: t("navbar.productTour") },
    { href: "/integration", label: t("footer.links.forFaculties") },
    { href: anchor("faq"), label: t("footer.links.faq") },
  ];
  const accessLinks: FooterNavLink[] = [
    { href: "/login", label: t("footer.links.login") },
    { href: "/register", label: t("footer.links.register") },
    { href: "/forgot-password", label: t("footer.links.forgotPassword") },
  ];
  const systemLinks: FooterNavLink[] = [
    { href: "/changelog", label: t("footer.links.changelog") },
    { href: "/privacy-policy", label: t("footer.privacy") },
    { href: "/terms-of-service", label: t("footer.terms") },
  ];

  const renderList = (links: FooterNavLink[]) => (
    <ul>
      {links.map((link) => (
        <li key={link.href + link.label}>
          <FooterLink href={link.href} className="lp-footer-nav-link">{link.label}</FooterLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="lp-footer-grid">
      <div className="lp-footer-brand">
        <Brand size={28} />
        <p>{t("footer.stripBrandBody")}</p>
        <div className="lp-footer-brand-actions">
          <a href={`mailto:${CONTACT_EMAIL}`} className="lp-footer-pill">
            <Mail size={15} aria-hidden="true" />
            {t("footer.links.contactMail")}
          </a>
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="lp-footer-textlink">
            {t("hero.ctaPlayStore")}
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>

      <nav className="lp-footer-col" aria-label={t("footer.aria.productLinks")}>
        <h3>{t("footer.columns.product")}</h3>
        {renderList(productLinks)}
      </nav>

      <nav className="lp-footer-col" aria-label={t("footer.aria.ecosystemLinks")}>
        <h3>{t("footer.columns.ecosystem")}</h3>
        <ul>
          {products.map((product) => (
            <li key={product.key}>
              <FooterLink href={product.url} className="lp-footer-nav-link lp-footer-product-link">
                <EcosystemLogoMark variant={product.logoVariant} size={16} tone="mono" />
                {product.name}
              </FooterLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav className="lp-footer-col" aria-label={t("footer.aria.accessLinks")}>
        <h3>{t("footer.columns.access")}</h3>
        {renderList(accessLinks)}
      </nav>

      <nav className="lp-footer-col" aria-label={t("footer.aria.systemLinks")}>
        <h3>{t("footer.columns.system")}</h3>
        {renderList(systemLinks)}
      </nav>
    </div>
  );
}

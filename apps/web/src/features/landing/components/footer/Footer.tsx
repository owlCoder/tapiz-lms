import { useNamespace } from "../../../../i18n/useNamespace";
import { BRAND } from "../../../../config/brand";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";
import { Brand } from "../primitives/Brand";
import { FooterLink } from "./FooterLink";
import "../../styles/footer.css";

/** The public pages' footer: where to go next, and who stands behind the product. */
export function Footer() {
  const { t } = useNamespace("landing");
  const links = [
    { href: "/login", label: t("footer.links.login") },
    { href: "/register", label: t("footer.links.register") },
    { href: "/product-tour", label: t("navbar.productTour") },
    { href: "/integration", label: t("footer.links.forFaculties") },
    { href: "/status", label: t("footer.links.statusPage") },
    { href: "/changelog", label: t("footer.links.changelog") },
    { href: "/privacy-policy", label: t("footer.privacy") },
    { href: "/terms-of-service", label: t("footer.terms") },
  ];

  return (
    <footer className="lp-footer">
      <div className="lp-footer-top-row">
        <Brand size={28} />
        <nav aria-label={t("footer.aria.systemLinks")}>
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <FooterLink href={link.href} className="lp-footer-nav-link">{link.label}</FooterLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="lp-footer-bottom">
        <PoweredBy />
        <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
        <span>{t("footer.copyright")}</span>
      </div>
    </footer>
  );
}

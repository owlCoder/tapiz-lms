import { Activity, FileText, History, Key, Layers, Lock, Mail, Play, Shield, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { BRAND } from "../../../../config/brand";
import { MakerLine } from "../../../../shared/components/ui/MakerLine";
import { SiteButton } from "../site/SiteButton";
import { Brand } from "../primitives/Brand";
import { FooterLink } from "./FooterLink";

/** The public pages' footer: where to go next, and who stands behind the product. */
export function Footer() {
  const { t } = useNamespace("landing");
  const groups = [
    {
      key: "product",
      links: [
        { href: "/about#features", label: t("navbar.features"), Icon: Layers },
        { href: "/about#demo", label: t("navbar.productTour"), Icon: Play },
        { href: "/changelog", label: t("footer.links.changelog"), Icon: History },
      ],
    },
    {
      key: "account",
      links: [
        { href: "/login", label: t("footer.links.login"), Icon: Lock },
        { href: "/register", label: t("footer.links.register"), Icon: UserPlus },
        { href: "/forgot-password", label: t("footer.links.forgotPassword"), Icon: Key },
      ],
    },
    {
      key: "legal",
      links: [
        { href: "/status", label: t("footer.links.statusPage"), Icon: Activity },
        { href: "/privacy-policy", label: t("footer.privacy"), Icon: Shield },
        { href: "/terms-of-service", label: t("footer.terms"), Icon: FileText },
      ],
    },
  ] as const;

  return (
    <footer className="site-footer">
      <div className="site-wrap site-footer__panel">
        <div className="site-footer__about">
          <Brand size={40} />
          <p>{t("footer.tagline")}</p>
          <div className="site-footer__actions">
            <SiteButton to="/login" variant="ink" className="is-compact" icon={<Lock size={15} />}>{t("footer.links.login")}</SiteButton>
            <a href={`mailto:${BRAND.supportEmail}`} className="site-button is-compact">
              <Mail size={15} aria-hidden="true" />
              {BRAND.supportEmail}
            </a>
          </div>
        </div>
        <nav aria-label={t("footer.aria.systemLinks")} className="site-footer__groups">
          {groups.map((group) => (
            <div key={group.key}>
              <h2>{t(`footer.groups.${group.key}`)}</h2>
              <ul>
                {group.links.map(({ href, label, Icon }) => (
                  <li key={href}>
                    <FooterLink href={href} className="site-footer__link">
                      <span aria-hidden="true"><Icon size={15} /></span>
                      {label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="site-footer__base">
          <MakerLine rights />
          <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer">{BRAND.websiteLabel}</a>
        </div>
      </div>
    </footer>
  );
}

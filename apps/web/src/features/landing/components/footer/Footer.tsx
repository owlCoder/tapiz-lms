import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Activity, CreditCard, ExternalLink, FileText, HelpCircle, Layers, LockIcon, Mail, Server, Shield, UserCheck } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { isExternalLink } from "../primitives/landingUtils";

function FooterLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  const external = isExternalLink(href);
  const content = (
    <>
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
      {external && <ExternalLink size={12} aria-hidden="true" />}
    </>
  );

  if (href.startsWith("#") || external) return <a href={href}>{content}</a>;
  return <Link to={href}>{content}</Link>;
}

export function Footer() {
  const { t } = useNamespace("landing");

  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer-grid">
        <div className="lp-footer-brand">
          <Brand />
          <p>{t("footer.tagline")}</p>
          <div className="lp-footer-socials" aria-label="Tapiz links">
            <FooterLink href="https://status.tapiz.site" icon={<Server size={14} />}>{t("footer.status")}</FooterLink>
          </div>
        </div>
        <nav aria-label="Footer product links">
          <strong>{t("footer.columns.product")}</strong>
          <FooterLink href="#product" icon={<Layers size={16} />}>{t("footer.links.features")}</FooterLink>
          <FooterLink href="#pricing" icon={<CreditCard size={16} />}>{t("footer.links.pricing")}</FooterLink>
          <FooterLink href="#faq" icon={<HelpCircle size={16} />}>{t("footer.links.faq")}</FooterLink>
        </nav>
        <nav aria-label="Footer access links">
          <strong>{t("footer.columns.access")}</strong>
          <FooterLink href="/login" icon={<LockIcon size={14} />}>{t("footer.links.login")}</FooterLink>
          <FooterLink href="/register" icon={<UserCheck size={14} />}>{t("footer.links.register")}</FooterLink>
          <FooterLink href="/forgot-password" icon={<Mail size={14} />}>{t("footer.links.forgotPassword")}</FooterLink>
        </nav>
        <nav aria-label="Footer system links">
          <strong>{t("footer.columns.system")}</strong>
          <FooterLink href="/changelog" icon={<Activity size={14} />}>{t("footer.links.changelog")}</FooterLink>
          <FooterLink href="/privacy-policy" icon={<Shield size={14} />}>{t("footer.privacy")}</FooterLink>
          <FooterLink href="/terms-of-service" icon={<FileText size={14} />}>{t("footer.terms")}</FooterLink>
        </nav>
      </div>
      <div className="lp-container lp-footer-bottom">
        <span>{t("footer.copyright")}</span>
        <span>{t("footer.status")}</span>
      </div>
    </footer>
  );
}

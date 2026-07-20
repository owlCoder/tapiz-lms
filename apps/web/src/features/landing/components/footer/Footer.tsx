import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CreditCard, ExternalLink, FileText, HelpCircle, History, Layers, Lock, Mail, Server, Shield, University, UserCheck } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { Brand } from "../primitives/Brand";
import { LogoMarkTile } from "../primitives/LogoMarkTile";
import { isExternalLink } from "../primitives/landingUtils";

function FooterLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  const external = isExternalLink(href);
  const pageLink = !href.startsWith("#");
  const content = (
    <>
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
      {pageLink && <ExternalLink size={12} aria-hidden="true" />}
    </>
  );

  if (href.startsWith("#") || external) return <a href={href}>{content}</a>;
  return <Link to={href}>{content}</Link>;
}

export function Footer() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  return (
    <footer className="lp-footer">
      <div className="lp-footer-course-pattern" aria-hidden="true"><span><i /><b /><b /></span><span><i /><b /><b /></span><span><i /><b /><b /></span><span><i /><b /><b /></span><span><i /><b /><b /></span></div>
      <div className="lp-footer-schedule" aria-hidden="true"><span /><span /><span /><span /></div>
      <div className="lp-footer-progress" aria-hidden="true"><i /><b /></div>
      <div className="lp-footer-course-edge" aria-hidden="true"><i /><i /><i /></div>
      <div className="lp-container lp-footer-grid">
        <div className="lp-footer-brand">
          <Brand />
          <p>{t("footer.tagline")}</p>
        </div>
        <nav aria-label={t("footer.aria.productLinks")}>
          <strong>{t("footer.columns.product")}</strong>
          <FooterLink href="#features" icon={<Layers size={16} />}>{t("footer.links.features")}</FooterLink>
          <FooterLink href="#ecosystem" icon={<ExternalLink size={16} />}>{t("footer.links.ecosystem")}</FooterLink>
          <FooterLink href="#pricing" icon={<CreditCard size={16} />}>{t("footer.links.pricing")}</FooterLink>
          <FooterLink href="#faq" icon={<HelpCircle size={16} />}>{t("footer.links.faq")}</FooterLink>
          <FooterLink href="/integration" icon={<University size={16} />}>{t("footer.links.forFaculties")}</FooterLink>
        </nav>
        <nav aria-label={t("footer.aria.ecosystemLinks")}>
          <strong>{t("footer.columns.ecosystem")}</strong>
          {products.map((product) => (
            <FooterLink key={product.key} href={product.url} icon={<LogoMarkTile variant={product.logoVariant} size={14} tone="mono" />}>
              {product.name}
            </FooterLink>
          ))}
        </nav>
        <nav aria-label={t("footer.aria.systemLinks")}>
          <strong>{t("footer.columns.system")}</strong>
          <FooterLink href="/status" icon={<Server size={14} />}>{t("footer.links.statusPage")}</FooterLink>
          <FooterLink href="/changelog" icon={<History size={14} />}>{t("footer.links.changelog")}</FooterLink>
          <FooterLink href="/privacy-policy" icon={<Shield size={14} />}>{t("footer.privacy")}</FooterLink>
          <FooterLink href="/terms-of-service" icon={<FileText size={14} />}>{t("footer.terms")}</FooterLink>
        </nav>
        <nav aria-label={t("footer.aria.accessLinks")}>
          <strong>{t("footer.columns.access")}</strong>
          <FooterLink href="/login" icon={<Lock size={14} />}>{t("footer.links.login")}</FooterLink>
          <FooterLink href="/register" icon={<UserCheck size={14} />}>{t("footer.links.register")}</FooterLink>
          <FooterLink href="/forgot-password" icon={<Mail size={14} />}>{t("footer.links.forgotPassword")}</FooterLink>
        </nav>
      </div>
      <div className="lp-container lp-footer-bottom">
        <span>{t("footer.copyright")}</span>
      </div>
    </footer>
  );
}

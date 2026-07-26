import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Activity, CreditCard, HelpCircle, History, Lock, Mail, Presentation, Scale, University, UserCheck, UserPlus, Zap } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { isExternalLink } from "../primitives/landingUtils";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";
import { FooterIllustration } from "./FooterIllustration";

function FooterLink({ href, icon, children }: { href: string; icon?: ReactNode; children: ReactNode }) {
  const external = isExternalLink(href);
  const content = icon ? (
    <>
      {icon}
      <span>{children}</span>
    </>
  ) : (
    children
  );
  if (href.startsWith("#") || external) return <a href={href}>{content}</a>;
  return <Link to={href}>{content}</Link>;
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

  return (
    <footer className="lp-footer">
      <div className="lp-footer-panel">
        <ThematicBgGlyphs sectionClass="lp-footer" />

        <div className="lp-container lp-footer-main">
          <div className="lp-footer-main-copy">
            <h2>{t("footer.moreHeadline")}</h2>
            <p>{t("footer.moreSub")}</p>

            <div className="lp-footer-rails">
              <span className="lp-footer-rail-label">{t("footer.railQuickLinks")}</span>

              <nav className="lp-footer-link-col">
                <FooterLink href="#features" icon={<Zap size={16} />}>{t("footer.links.features")}</FooterLink>
                <FooterLink href="#suite" icon={<Presentation size={16} />}>{t("footer.links.suite")}</FooterLink>
                <FooterLink href="#pricing" icon={<CreditCard size={16} />}>{t("footer.links.pricing")}</FooterLink>
                <FooterLink href="#faq" icon={<HelpCircle size={16} />}>{t("footer.links.faq")}</FooterLink>
                <FooterLink href="/integration" icon={<University size={16} />}>{t("footer.links.forFaculties")}</FooterLink>
              </nav>

              <span className="lp-footer-rail-label">{t("footer.railAccount")}</span>

              <nav className="lp-footer-link-col">
                <FooterLink href="/login" icon={<UserCheck size={16} />}>{t("footer.links.login")}</FooterLink>
                <FooterLink href="/register" icon={<UserPlus size={16} />}>{t("footer.links.register")}</FooterLink>
                <FooterLink href="/status" icon={<Activity size={16} />}>{t("footer.links.statusPage")}</FooterLink>
              </nav>
            </div>
          </div>

          <div className="lp-footer-visual">
            <FooterIllustration />
          </div>
        </div>

        <div className="lp-container lp-footer-strip-wrap">
          <div className="lp-footer-strip">
            <ThematicBgGlyphs sectionClass="lp-footer-strip" />

            <div className="lp-footer-strip-col lp-footer-strip-col-brand">
              <Brand size={30} />
              <p>{t("footer.stripBrandBody")}</p>
            </div>

            <div className="lp-footer-strip-col lp-footer-strip-col-mid">
              <span className="lp-footer-strip-label">{t("footer.stripContactLabel")}</span>
              <p>{t("footer.stripContactBody")}</p>
              <a href="mailto:admin@example.com" className="lp-footer-strip-link">
                <Mail size={15} />
                <span>{t("footer.stripContactCta")}</span>
              </a>
            </div>

            <div className="lp-footer-strip-col lp-footer-strip-col-end">
              <span className="lp-footer-strip-label">{t("footer.stripChangelogLabel")}</span>
              <p>{t("footer.stripChangelogBody")}</p>
              <Link to="/changelog" className="lp-footer-strip-link">
                <History size={15} />
                <span>{t("footer.stripBrandCta")}</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="lp-container lp-footer-legal">
          <span className="lp-footer-copyright">{t("footer.copyright")}</span>
          <ul className="lp-footer-legal-links">
            <li>
              <FooterLink href="/privacy-policy" icon={<Lock size={14} />}>{t("footer.privacy")}</FooterLink>
            </li>
            <li>
              <FooterLink href="/terms-of-service" icon={<Scale size={14} />}>{t("footer.terms")}</FooterLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

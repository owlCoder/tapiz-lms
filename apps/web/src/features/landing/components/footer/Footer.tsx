import { Activity, ChevronUp } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FooterColumns } from "./FooterColumns";
import { FooterCta } from "./FooterCta";
import { FooterLink } from "./FooterLink";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";
import "../../styles/footer.css";

/*
 * Editorial-frame footer (see ../../DESIGN.md): an accent CTA band, then a
 * soft sheet with the brand column, four link columns, the legal row and a
 * giant serif wordmark bleeding off the bottom edge.
 */
export function Footer() {
  const { t } = useNamespace("landing");

  return (
    <footer className="lp-footer">
      <FooterCta />

      <div className="lp-footer-sheet">
        <FooterColumns />

        <div className="lp-footer-bottom">
          <span>{t("footer.copyright")}</span>
          <PoweredBy />
          <div className="lp-footer-bottom-actions">
            <FooterLink href="/status" className="lp-footer-status">
              <Activity size={14} aria-hidden="true" />
              {t("footer.links.statusPage")}
            </FooterLink>
            <button type="button" className="lp-footer-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <ChevronUp size={14} aria-hidden="true" />
              {t("footer.aria.backToTop")}
            </button>
          </div>
        </div>

        <div className="lp-footer-wordmark" aria-hidden="true">Tapiz</div>
      </div>
    </footer>
  );
}

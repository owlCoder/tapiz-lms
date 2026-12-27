import { Link } from "react-router-dom";
import { BRAND } from "../../../config/brand";
import { useNamespace } from "../../../i18n/useNamespace";
import { MakerLine } from "./MakerLine";
import "./public-footer.css";

/** The foot of sign-in and shared pages: a few links and who makes the product. */
export function PublicFooter({ className = "" }: { className?: string }) {
  const { t } = useNamespace("common");

  return (
    <footer className={`public-footer ${className}`.trim()}>
      <nav className="public-footer__links">
        <Link to="/about">{t("about.system")}</Link>
        <Link to="/privacy-policy">{t("sidebar.privacy")}</Link>
        <Link to="/terms-of-service">{t("sidebar.terms")}</Link>
        <a href={`mailto:${BRAND.supportEmail}`} title={BRAND.supportEmail}>{t("about.support")}</a>
      </nav>
      <MakerLine rights />
    </footer>
  );
}

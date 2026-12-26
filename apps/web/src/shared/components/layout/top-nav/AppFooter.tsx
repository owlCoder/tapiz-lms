import { Link } from "react-router-dom";
import { Globe, Mail, Shield, FileText } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { BRAND } from "../../../../config/brand";
import { PoweredBy } from "../../ui/PoweredBy";

export function AppFooter() {
  const { t } = useNamespace("common");
  return (
    <footer className="app-footer">
      <PoweredBy />
      <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer"><Globe size={14} />{BRAND.websiteLabel}</a>
      <a href={`mailto:${BRAND.supportEmail}`}><Mail size={14} />{BRAND.supportEmail}</a>
      <span className="flex-1" />
      <Link to="/privacy-policy"><Shield size={14} />{t("sidebar.privacy")}</Link>
      <Link to="/terms-of-service"><FileText size={14} />{t("sidebar.terms")}</Link>
      <span>© {new Date().getFullYear()} {BRAND.company}</span>
    </footer>
  );
}

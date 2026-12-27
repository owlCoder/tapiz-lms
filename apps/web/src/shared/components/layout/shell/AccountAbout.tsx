import { Link } from "react-router-dom";
import { ChevronRight, FileText, Globe, Mail, Shield } from "@tapizlabs/ui";
import { BRAND } from "../../../../config/brand";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LmsMark } from "../../ui/LmsMark";
import { MakerLine } from "../../ui/MakerLine";

declare const __APP_VERSION__: string;

/** The product and its version, how to reach its maker and the legal pages. */
export function AccountAbout({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useNamespace("common");
  const chevron = <span className="app-account-end"><ChevronRight size={15} /></span>;

  return (
    <div className="app-about">
      <div className="app-about__product">
        <LmsMark size={48} />
        <p>{BRAND.product}</p>
        <span>{t("common.version", { version: __APP_VERSION__ })}</span>
      </div>
      <div className="app-about__contacts">
        <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer" title={BRAND.websiteLabel}><Globe size={18} />{t("about.website")}</a>
        <a href={`mailto:${BRAND.supportEmail}`} title={BRAND.supportEmail}><Mail size={18} />{t("about.support")}</a>
      </div>
      <div>
        <Link to="/privacy-policy" onClick={onNavigate} className="app-account-row"><Shield size={16} />{t("sidebar.privacy")}{chevron}</Link>
        <Link to="/terms-of-service" onClick={onNavigate} className="app-account-row"><FileText size={16} />{t("sidebar.terms")}{chevron}</Link>
      </div>
      <MakerLine className="app-about__maker" />
    </div>
  );
}

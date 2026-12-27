import { FileText, Globe, Info, Mail, Server } from "@tapizlabs/ui";
import { BRAND } from "../../../../config/brand";
import { useNamespace } from "../../../../i18n/useNamespace";
import { MakerLine } from "../../../../shared/components/ui/MakerLine";
import { dateLocale } from "../../../../utils/date";
import { SettingsBlock } from "../shared/SettingsBlock";
import { AboutLink } from "./AboutLink";

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
const BUILD_DATE = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : new Date().toISOString();

export function AboutBlock() {
  const { t } = useNamespace("dashboard");
  const { t: tSettings } = useNamespace("settings");
  const buildDate = new Date(BUILD_DATE).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" });

  return (
    <SettingsBlock icon={<Info size={16} />} title={tSettings("nav.about")}>
      <p className="py-3 text-xs text-txt-3">
        <strong className="text-sm text-txt-1">Tapiz LMS</strong> v{VERSION} · {buildDate}
      </p>
      <div className="grid grid-cols-2 gap-2 border-t border-(--tapiz-card-border) py-3">
        <AboutLink to="/changelog" icon={<FileText size={14} />}>{t("aboutSection.changelog")}</AboutLink>
        <AboutLink to="/status" icon={<Server size={14} />}>{t("aboutSection.statusSystem")}</AboutLink>
        <AboutLink to="/terms-of-service" icon={<Info size={14} />}>{t("aboutSection.terms")}</AboutLink>
        <AboutLink to={BRAND.websiteUrl} icon={<Globe size={14} />}>{BRAND.websiteLabel}</AboutLink>
        <span className="col-span-2 grid"><AboutLink to={`mailto:${BRAND.supportEmail}`} icon={<Mail size={14} />}>{BRAND.supportEmail}</AboutLink></span>
      </div>
      <div className="border-t border-(--tapiz-card-border) py-3">
        <MakerLine />
      </div>
    </SettingsBlock>
  );
}

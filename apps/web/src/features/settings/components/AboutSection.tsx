import { Link } from "react-router-dom";
import {
  Calendar,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Mail,
  Server,
  Package,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../shared/components/ui/EcosystemLogoMark";
import { dateLocale } from "../../../utils/date";
import { SettingsPageSection } from "./shared/SettingsPageSection";
import { BRAND } from "../../../config/brand";
import { PoweredBy } from "../../../shared/components/ui/PoweredBy";
import "./AboutSection.css";

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
const BUILD_DATE = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : new Date().toISOString();

function Fact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="about-fact flex items-center gap-3 px-4 py-3.5">
      <span className="about-fact-icon grid size-8 shrink-0 place-items-center rounded-lg">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-2xs font-semibold uppercase tracking-[0.08em] text-txt-3">{label}</dt>
        <dd className="mt-0.5 truncate text-sm font-semibold text-txt-1">{value}</dd>
      </div>
    </div>
  );
}

function ResourceLink({
  to,
  icon,
  children,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      target="_blank"
      rel="noopener noreferrer"
      className="about-resource-link flex min-h-14 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary-300 motion-reduce:transition-none"
    >
      <span className="about-resource-icon grid size-8 place-items-center rounded-lg">{icon}</span>
      <span className="min-w-0 flex-1">{children}</span>
      <ExternalLink size={15} className="shrink-0 text-txt-3" />
    </Link>
  );
}

export function AboutSection() {
  const { t } = useNamespace("dashboard");
  const buildDate = new Date(BUILD_DATE).toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <SettingsPageSection title="Tapiz LMS" description={t("aboutSection.appDesc")}>
        <div className="about-brand-card overflow-hidden rounded-2xl">
          <div className="about-brand-hero relative flex items-center gap-4 overflow-hidden px-5 py-6 sm:px-6">
            <div className="about-brand-orbits" aria-hidden="true"><i /><i /><i /></div>
            <div className="about-brand-mark grid size-13 shrink-0 place-items-center rounded-2xl">
              <EcosystemLogoMark variant="lms" size={31} tone="mono" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="about-brand-title font-display text-lg font-bold">Tapiz LMS</h2>
                <span className="about-release rounded-md px-2 py-0.5 text-3xs font-bold tracking-[0.1em]">
                  RELEASE
                </span>
              </div>
              <p className="about-brand-copy mt-1 text-xs-plus leading-relaxed">{t("aboutSection.appDesc")}</p>
            </div>
          </div>
          <dl className="about-facts-grid grid sm:grid-cols-2">
            <Fact icon={<Package size={15} />} label={t("aboutSection.version")} value={`v${VERSION}`} />
            <Fact icon={<Server size={15} />} label={t("aboutSection.environment")} value="Production" />
            <Fact icon={<Cpu size={15} />} label={t("aboutSection.platform")} value="Web · React + Vite" />
            <Fact icon={<Calendar size={15} />} label={t("aboutSection.lastUpdate")} value={buildDate} />
          </dl>
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("aboutSection.resources")}
        description={t("aboutSection.resourcesDesc")}
      >
        <div className="about-resource-grid grid gap-3 sm:grid-cols-2">
          <ResourceLink to="/changelog" icon={<FileText size={15} />}>
            {t("aboutSection.changelog")}
          </ResourceLink>
          <ResourceLink to="/status" icon={<Server size={15} />}>
            {t("aboutSection.statusSystem")}
          </ResourceLink>
          <ResourceLink to={BRAND.websiteUrl} icon={<Globe size={15} />}>
            {BRAND.websiteLabel}
          </ResourceLink>
          <ResourceLink to={`mailto:${BRAND.supportEmail}`} icon={<Mail size={15} />}>
            {BRAND.supportEmail}
          </ResourceLink>
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("aboutSection.legal")}
        description={t("aboutSection.legalDesc")}
      >
        <div className="about-legal-card rounded-2xl p-3">
          <ResourceLink to="/terms-of-service" icon={<Info size={15} />}>
            {t("aboutSection.terms")}
          </ResourceLink>
          <p className="px-3 pb-1 pt-3 text-xs text-txt-3">
            {t("aboutSection.copyright", { year: new Date().getFullYear() })}
          </p>
          <div className="px-3 pb-1 text-xs text-txt-2">
            <PoweredBy />
          </div>
        </div>
      </SettingsPageSection>
    </div>
  );
}

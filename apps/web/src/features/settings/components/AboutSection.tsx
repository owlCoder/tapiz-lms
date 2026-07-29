import { Link } from "react-router-dom";
import {
  Calendar,
  Cpu,
  ExternalLink,
  FileText,
  Info,
  Server,
  Package,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../shared/components/ui/EcosystemLogoMark";
import { dateLocale } from "../../../utils/date";
import { SettingsPageSection } from "./shared/SettingsPageSection";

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
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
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
      className="flex min-h-14 items-center gap-3 rounded-xl border border-border-hi bg-ink-000/45 px-4 py-3 text-sm font-semibold text-txt-1 outline-none transition-[background-color,border-color,color] duration-150 hover:border-primary-300/40 hover:bg-ink-100 hover:text-primary-300 focus-visible:ring-2 focus-visible:ring-primary-300 motion-reduce:transition-none"
    >
      <span className="grid size-8 place-items-center rounded-lg bg-primary-300/9 text-primary-300">{icon}</span>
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
        <div className="overflow-hidden rounded-xl border border-border-hi bg-ink-000/45">
          <div className="flex items-center gap-4 px-5 py-5">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink-100 text-txt-1">
              <EcosystemLogoMark variant="lms" size={30} tone="mono" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-txt-1">Tapiz LMS</h2>
                <span className="rounded-md border border-primary-300/25 bg-primary-300/8 px-2 py-0.5 text-3xs font-bold tracking-[0.1em] text-primary-300">
                  RELEASE
                </span>
              </div>
              <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">{t("aboutSection.appDesc")}</p>
            </div>
          </div>
          <dl className="grid border-t border-border/70 sm:grid-cols-2 sm:[&>*:nth-child(odd)]:border-r sm:[&>*:nth-child(n+3)]:border-t">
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
        <div className="grid gap-3 sm:grid-cols-2">
          <ResourceLink to="/changelog" icon={<FileText size={15} />}>
            {t("aboutSection.changelog")}
          </ResourceLink>
          <ResourceLink to="/status" icon={<Server size={15} />}>
            {t("aboutSection.statusSystem")}
          </ResourceLink>
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("aboutSection.legal")}
        description={t("aboutSection.legalDesc")}
      >
        <div className="rounded-2xl border border-border-hi bg-ink-000/45 p-3">
          <ResourceLink to="/terms-of-service" icon={<Info size={15} />}>
            {t("aboutSection.terms")}
          </ResourceLink>
          <p className="px-3 pb-1 pt-3 text-xs text-txt-3">
            {t("aboutSection.copyright", { year: new Date().getFullYear() })}
          </p>
        </div>
      </SettingsPageSection>
    </div>
  );
}

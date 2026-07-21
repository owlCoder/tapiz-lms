import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "../../../shared/components/ui/EcosystemLogoMark";
import { dateLocale } from "../../../utils/date";

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
const BUILD_DATE = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : new Date().toISOString();

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-border/50 bg-ink-100/45 px-3.5 py-2.5">
      <span className="text-[13px] font-medium text-txt-3">{label}</span>
      <span className="text-right text-[13px] font-semibold text-txt-1">{value}</span>
    </div>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export function AboutSection() {
  const { t } = useNamespace("dashboard");
  return (
    <div style={{ animation: "var(--animate-fade-in-up, fadeInUp 0.3s ease)" }} className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-primary-300/18 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-200)),var(--color-ink-200))] p-5">
        <div aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full border border-primary-300/10" />
        <div aria-hidden className="absolute -right-4 -top-4 size-20 rounded-full border border-primary-300/10" />
        <div className="relative flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-primary-300/22 bg-primary-300/9 text-txt-1">
            <EcosystemLogoMark variant="lms" size={32} tone="mono" />
          </div>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-txt-1">Tapiz LMS</h2>
              <span className="rounded-lg border border-primary-300/20 bg-primary-300/8 px-2 py-1 text-[10px] font-bold tracking-[0.1em] text-primary-300">RELEASE</span>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-txt-3">
          {t("aboutSection.appDesc")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 rounded-2xl border border-border/55 bg-ink-200/72 p-4 sm:p-5">
        <InfoRow label={t("aboutSection.version")} value={`v${VERSION}`} />
        <InfoRow label={t("aboutSection.environment")} value="Production" />
        <InfoRow label={t("aboutSection.platform")} value="Web (React + Vite)" />
        <InfoRow label={t("aboutSection.author")} value="Tapiz Labs" />
        <InfoRow
          label={t("aboutSection.lastUpdate")}
          value={new Date(BUILD_DATE).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/changelog"
          target="_blank"
          className="flex min-h-12 items-center justify-between rounded-xl border border-border/55 bg-ink-200/72 px-4 py-3 text-sm font-semibold text-txt-1 transition-colors hover:border-primary-300/35 hover:bg-ink-300/60 hover:text-primary-300"
        >
          <span>{t("aboutSection.changelog")}</span>
          <ExternalLinkIcon />
        </Link>
        <Link
          to="/status"
          target="_blank"
          className="flex min-h-12 items-center justify-between rounded-xl border border-border/55 bg-ink-200/72 px-4 py-3 text-sm font-semibold text-txt-1 transition-colors hover:border-primary-300/35 hover:bg-ink-300/60 hover:text-primary-300"
        >
          <span>{t("aboutSection.statusSystem")}</span>
          <ExternalLinkIcon />
        </Link>
      </div>

      <p className="px-3 text-center text-xs leading-relaxed text-txt-4">
        {t("aboutSection.copyright", { year: new Date().getFullYear() })}<br />
        {t("aboutSection.terms") && (
          <Link target="_blank" to="/terms-of-service" className="underline hover:text-primary-300 transition-colors">{t("aboutSection.terms")}</Link>
        )}
      </p>
    </div>
  );
}

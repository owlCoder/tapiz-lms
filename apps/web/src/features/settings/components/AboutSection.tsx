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
    <div className="flex items-center justify-between py-3" style={{ borderBottom: "1px solid var(--color-border, #e5e7eb)" }}>
      <span className="text-sm font-medium text-txt-2">{label}</span>
      <span className="text-sm font-semibold text-txt-1">{value}</span>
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
    <div style={{ animation: "var(--animate-fade-in-up, fadeInUp 0.3s ease)" }} className="max-w-lg mx-auto">

      {/* App identity */}
      <div className="flex flex-col items-center text-center mb-8 pt-2">
        <div className="mb-4 text-txt-1">
          <EcosystemLogoMark variant="lms" size={56} tone="mono" />
        </div>
        <h2 className="text-xl font-bold text-txt-1 mb-1">Tapiz LMS</h2>
        <p className="text-sm text-txt-2 max-w-xs leading-relaxed">
          {t("aboutSection.appDesc")}
        </p>
        <span className="mt-3 px-2.5 py-1 rounded-full text-xs font-bold tracking-[0.12em] text-primary-300 bg-tint-lavender border border-primary-300/20">
          v{VERSION} · RELEASE
        </span>
      </div>

      {/* Info rows */}
      <div className="mb-6">
        <InfoRow label={t("aboutSection.version")} value={`v${VERSION}`} />
        <InfoRow label={t("aboutSection.environment")} value="Production" />
        <InfoRow label={t("aboutSection.platform")} value="Web (React + Vite)" />
        <InfoRow label={t("aboutSection.author")} value="Tapiz Labs" />
        <InfoRow
          label={t("aboutSection.lastUpdate")}
          value={new Date(BUILD_DATE).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}
        />
      </div>

      {/* Links */}
      <div className="flex flex-col gap-2 mb-8">
        <Link
          to="/changelog"
          target="_blank"
          className="rounded-lg flex items-center justify-between px-4 py-3 text-sm font-medium text-txt-1 bg-ink-100 border border-border hover:border-primary-300 hover:text-primary-300 transition-colors"
        >
          <span>{t("aboutSection.changelog")}</span>
          <ExternalLinkIcon />
        </Link>
        <Link
          to="/status"
          target="_blank"
          className="rounded-lg flex items-center justify-between px-4 py-3 text-sm font-medium text-txt-1 bg-ink-100 border border-border hover:border-primary-300 hover:text-primary-300 transition-colors"
        >
          <span>{t("aboutSection.statusSystem")}</span>
          <ExternalLinkIcon />
        </Link>
      </div>

      {/* Legal / footer note */}
      <p className="text-center text-xs text-txt-3 leading-relaxed">
        {t("aboutSection.copyright", { year: new Date().getFullYear() })}<br />
        {t("aboutSection.terms") && (
          <Link target="_blank" to="/terms-of-service" className="underline hover:text-primary-300 transition-colors">{t("aboutSection.terms")}</Link>
        )}
      </p>
    </div>
  );
}

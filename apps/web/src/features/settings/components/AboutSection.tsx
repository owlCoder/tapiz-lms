import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

declare const __APP_VERSION__: string;

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "26.5.18";

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between py-3" style={{ borderBottom: "1px solid var(--color-border, #e5e7eb)" }}>
      <span className="text-xs font-mono text-gray-500">{label}</span>
      <span className="text-xs font-semibold text-gray-800">{value}</span>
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
        <div className="mb-4">
          <LogoMark size={56} className="bg-primary-900 text-white" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Tapiz LMS</h2>
        <p className="text-sm text-gray-500 max-w-xs leading-relaxed">
          {t("aboutSection.appDesc")}
        </p>
        <span className="mt-3 px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-widest text-primary-700 bg-primary-50 border border-primary-200">
          v{VERSION} · RELEASE
        </span>
      </div>

      {/* Info rows */}
      <div className="mb-6">
        <InfoRow label={t("aboutSection.version")} value={`v${VERSION}`} />
        <InfoRow label={t("aboutSection.environment")} value="Production" />
        <InfoRow label={t("aboutSection.platform")} value="Web (React + Vite)" />
        <InfoRow label={t("aboutSection.author")} value="Tapiz Labs" />
        <InfoRow label={t("aboutSection.lastUpdate")} value="18. maj 2026." />
      </div>

      {/* Links */}
      <div className="flex flex-col gap-2 mb-8">
        <Link
          to="/changelog"
          target="_blank"
          className="flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:border-primary-300 hover:text-primary-700 transition-colors"
        >
          <span>{t("aboutSection.changelog")}</span>
          <ExternalLinkIcon />
        </Link>
        <Link
          to="/status"
          target="_blank"
          className="flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:border-primary-300 hover:text-primary-700 transition-colors"
        >
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
            {t("aboutSection.statusSystem")}
          </span>
          <ExternalLinkIcon />
        </Link>
      </div>

      {/* Legal / footer note */}
      <p className="text-center text-[11px] text-gray-400 leading-relaxed">
        {t("aboutSection.copyright", { year: new Date().getFullYear() })}<br />
        {t("aboutSection.terms") && (
          <Link to="/status" className="underline hover:text-primary-600 transition-colors">{t("aboutSection.terms")}</Link>
        )}
      </p>
    </div>
  );
}

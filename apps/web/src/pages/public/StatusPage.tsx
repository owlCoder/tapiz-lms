import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Activity, ExternalLink } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { useNamespace } from "../../i18n/useNamespace";
import { useLanguage } from "../../shared/hooks/useLanguage";
import { useHealthReadyQuery } from "../../features/dashboard";

const OK_COLOR = "#1D9E75";
const DOWN_COLOR = "#D4537E";

function ServiceRow({ name, ok, last, labels }: { name: string; ok: boolean; last?: boolean; labels: { up: string; down: string } }) {
  const color = ok ? OK_COLOR : DOWN_COLOR;
  return (
    <div
      className="flex items-center px-4 sm:px-5 py-3 sm:py-3.5 bg-ink-200"
      style={{ borderBottom: last ? "none" : "1px solid var(--color-border)" }}
    >
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <span className="h-1.5 w-1.5 shrink-0" style={{ background: color }} />
        <span className="text-xs sm:text-sm truncate text-txt-2">{name}</span>
      </div>
      <span
        className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap shrink-0"
        style={{ color, background: `${color}1f`, border: `1px solid ${color}30` }}
      >
        <span className="h-1.5 w-1.5 shrink-0" style={{ background: color }} />
        {ok ? labels.up : labels.down}
      </span>
    </div>
  );
}

export default function StatusPage() {
  const { t } = useNamespace("misc");
  const { language } = useLanguage();
  const { data, isLoading, isError } = useHealthReadyQuery();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const appOk = !isError;
  const dbOk = !isError && data?.database.status === "connected";
  const allOk = appOk && dbOk;

  const overallColor = allOk ? OK_COLOR : DOWN_COLOR;
  const overallBg = allOk ? "rgba(29,158,117,0.06)" : "rgba(212,83,126,0.06)";
  const overallBorder = allOk ? "rgba(29,158,117,0.25)" : "rgba(212,83,126,0.25)";

  const badgeLabels = { up: t("status.operational"), down: t("status.unavailable") };

  const locale = language === "sr-Cyrl" ? "sr-Cyrl-RS" : language === "hu" ? "hu-HU" : language === "fr" ? "fr-FR" : language === "en" ? "en-GB" : "sr-Latn-RS";
  const dateLabel = new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="min-h-screen overflow-x-clip bg-ink-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 opacity-80"
        style={{
          background:
            "radial-gradient(circle at 15% 0%, color-mix(in srgb, var(--color-signal-400) 12%, transparent), transparent 32rem), linear-gradient(180deg, var(--color-ink-200), var(--color-ink-100) 18rem)",
        }}
      />
      <header
        className="border-b sticky top-0 z-10"
        style={{ borderColor: "var(--color-border)", background: "color-mix(in srgb, var(--color-ink-200) 92%, transparent)", backdropFilter: "blur(10px)" }}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <EcosystemLogoMark variant="lms" size={24} className="shrink-0" />
            <span className="font-display font-bold text-sm truncate text-txt-1">Tapiz LMS</span>
            <span className="text-[11px] shrink-0 ml-0.5 text-txt-4">{t("status.path")}</span>
          </Link>
          <Link to="/" className="text-sm transition-colors hover:text-primary-300 shrink-0 ml-4 text-txt-3">
            ← {t("changelog.back")}
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <PageHeader
            icon={<Activity size={18} />}
            title={isLoading ? t("status.loading") : allOk ? t("status.allOk") : t("status.someDown")}
            subtitle={t("status.label")}
            className="mb-2"
          />
          <p className="text-[12px] mt-1.5 text-txt-4">{dateLabel}</p>
        </div>

        {/* Overall banner */}
        {!isLoading && (
          <div className="mb-8 px-4 sm:px-5 py-4 relative overflow-hidden" style={{ background: overallBg, border: `1px solid ${overallBorder}` }}>
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${overallColor}, transparent)` }} />
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse" style={{ background: overallColor }} />
              <span className="text-[11px] font-bold" style={{ color: overallColor }}>
                {allOk ? "OPERATIONAL" : "OUTAGE"}
              </span>
            </div>
          </div>
        )}
        {isLoading && (
          <div className="mb-8 h-12 animate-pulse" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }} />
        )}

        {/* Services */}
        <div className="mb-10 sm:mb-12">
          <h2 className="font-display font-bold text-base sm:text-lg mb-3 text-txt-1">{t("status.sections.services")}</h2>
          <div className="flex flex-col overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
            <ServiceRow name={t("status.app")} ok={appOk} labels={badgeLabels} />
            <ServiceRow name={t("status.database")} ok={dbOk} last labels={badgeLabels} />
          </div>
        </div>

        {/* Full platform status link */}
        <a
          href="https://status.tapiz.site"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg group flex items-center justify-between gap-3 px-4 sm:px-5 py-4 bg-ink-200 border border-border hover:border-border-hi hover:bg-ink-300 transition-colors no-underline"
        >
          <span className="text-xs sm:text-sm text-txt-2 group-hover:text-txt-1 transition-colors">
            {t("status.fullStatusLink")}
          </span>
          <ExternalLink size={14} className="text-txt-4 group-hover:text-primary-300 transition-colors shrink-0" />
        </a>
      </div>
    </div>
  );
}

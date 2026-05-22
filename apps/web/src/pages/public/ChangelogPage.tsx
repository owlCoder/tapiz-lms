import { useEffect, useState } from "react";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LogoMark } from "../../shared/components/icons";
import { ensureNamespace } from "../../i18n/config";

interface ChangeEntry {
  type: "new" | "improved" | "fix";
  key: string;
}

interface Release {
  version: string;
  date: string;
  tag: string;
  changes: ChangeEntry[];
}

const TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  new:      { color: "#1D9E75", bg: "rgba(29,158,117,0.12)" },
  improved: { color: "#378ADD", bg: "rgba(55,138,221,0.12)" },
  fix:      { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
};

const TAG_COLORS: Record<string, { color: string; bg: string }> = {
  release: { color: "var(--color-primary-300)", bg: "color-mix(in srgb, var(--color-primary-300) 10%, transparent)" },
  beta:    { color: "#BA7517",                  bg: "rgba(186,117,23,0.12)" },
  hotfix:  { color: "#D4537E",                  bg: "rgba(212,83,126,0.12)" },
};

function TypeBadge({ type, label }: { type: string; label: string }) {
  const c = TYPE_COLORS[type] ?? TYPE_COLORS.new;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-black tracking-widest shrink-0"
      style={{ color: c.color, background: c.bg, border: `1px solid ${c.color}30` }}>
      {label}
    </span>
  );
}

function TagBadge({ tag, label }: { tag: string; label: string }) {
  const c = TAG_COLORS[tag] ?? TAG_COLORS.release;
  return (
    <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest font-mono"
      style={{ color: c.color, background: c.bg, border: `1px solid ${c.color}30` }}>
      {label}
    </span>
  );
}

const LOCALE_MAP: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  hu: "hu-HU",
  fr: "fr-FR",
};

function formatDate(iso: string, lang: string) {
  const locale = LOCALE_MAP[lang] ?? "sr-Latn-RS";
  return new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}

export default function ChangelogPage() {
  const { t, i18n } = useTranslation(["misc", "changelog"]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { ensureNamespace("changelog"); }, [i18n.language]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, []);

  useEffect(() => {
    fetch("/changelog.json")
      .then(r => r.json())
      .then(data => { setReleases(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <>
    <SEOHead title="Changelog" description="Istorija promena i novih funkcionalnosti Tapiz LMS platforme." canonical="/changelog" />
    <div className="min-h-screen" style={{ background: "var(--color-ink-100)" }}>
      {/* Nav */}
      <header className="border-b" style={{ borderColor: "var(--color-border)", background: "var(--color-ink-200)" }}>
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark size={24} className="bg-primary-900 text-white" />
            <span className="font-display font-bold text-sm" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{t("misc:changelog.path")}</span>
          </Link>
          <Link to="/" className="text-sm transition-colors hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>← {t("misc:changelog.back")}</Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">

        {/* Header */}
        <div className="mb-12">
          <div className="kicker text-primary-300 mb-3">{t("misc:changelog.label")}</div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-bold tracking-[-0.04em] leading-tight text-txt-1 mb-3">
            {t("misc:changelog.title")}
          </h1>
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            {t("misc:changelog.subtitle")}
          </p>
        </div>

        {loading && (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-6 animate-pulse" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", height: 140 }} />
            ))}
          </div>
        )}

        {!loading && releases.length === 0 && (
          <div className="text-center py-20 font-mono text-sm" style={{ color: "var(--color-txt-4)" }}>
            {t("misc:changelog.empty")}
          </div>
        )}

        {/* Releases timeline */}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-1.75 top-2 bottom-2 w-px hidden sm:block" style={{ background: "var(--color-border)" }} />

          <div className="flex flex-col gap-10">
            {releases.map((release, ri) => (
              <div key={ri} className="sm:pl-10 relative">
                {/* Timeline dot */}
                <div className="hidden sm:block absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full"
                  style={{ background: ri === 0 ? "var(--color-primary-300)" : "var(--color-ink-400)", border: "2px solid var(--color-border)", zIndex: 1 }} />

                {/* Release card */}
                <div style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}>
                  {/* Card header */}
                  <div className="flex items-center justify-between px-5 py-4 gap-4 flex-wrap"
                    style={{ borderBottom: "1px solid var(--color-border)", background: ri === 0 ? "color-mix(in srgb, var(--color-primary-300) 4%, var(--color-ink-200))" : "var(--color-ink-300)" }}>
                    <div className="flex items-center gap-3">
                      <span className="font-display font-black text-base" style={{ color: "var(--color-txt-1)" }}>
                        v{release.version}
                      </span>
                      <TagBadge tag={release.tag} label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag.toUpperCase() })} />
                    </div>
                    <span className="text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>
                      {formatDate(release.date, i18n.language)}
                    </span>
                  </div>

                  {/* Changes */}
                  <div className="p-5 flex flex-col gap-2.5">
                    {release.changes.map((change, ci) => (
                      <div key={ci} className="flex items-start gap-3">
                        <TypeBadge type={change.type} label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type.toUpperCase() })} />
                        <span className="text-sm leading-snug" style={{ color: "var(--color-txt-2)" }}>{t(`changelog:${change.key}`, { defaultValue: change.key })}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
    </>
  );
}

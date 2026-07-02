import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Moon, Sun } from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { Brand } from "../../features/landing/components/primitives/Brand";

export type LegalSection = { title: string; text: string };

function LegalParagraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n/).filter(Boolean).map((paragraph) => (
        <p key={paragraph} className="text-sm leading-7 text-[var(--color-txt-2)]">{paragraph}</p>
      ))}
    </>
  );
}

function legalTitle(title: string) {
  return title.replace(/^\s*\d+[).\s]+/, "");
}

export function LegalPageScaffold({
  canonical,
  title,
  intro,
  sections,
  lastUpdated,
  labels,
}: {
  canonical: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
  backLabel?: string;
  labels: {
    status: string;
    privacy: string;
    terms: string;
    changelog: string;
  };
}) {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation("common");

  return (
    <>
      <SEOHead title={title} description={intro} canonical={canonical} />
      <div className="min-h-screen overflow-x-clip bg-[var(--color-bg)] text-[var(--color-txt-1)]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 opacity-80"
          style={{
            background:
              "radial-gradient(circle at 15% 0%, rgba(56,212,240,0.12), transparent 32rem), linear-gradient(180deg, var(--color-ink-200), var(--color-bg) 18rem)",
          }}
        />
        <header className="lp-header">
          <div className="lp-container lp-nav-shell">
            <Brand />
            <nav className="hidden justify-self-center md:flex md:items-center md:gap-1" aria-label={t("a11y.legalNavigation")}>
              <NavLink to="/status" label={labels.status} />
              <NavLink to="/privacy-policy" label={labels.privacy} />
              <NavLink to="/terms-of-service" label={labels.terms} />
              <NavLink to="/changelog" label={labels.changelog} />
            </nav>
            <div className="lp-nav-actions">
              <div className="lp-lang"><LanguageSwitcher variant="full" /></div>
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label={t("a11y.toggleTheme")}
                className="lp-icon-button"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mb-6 border border-[var(--color-border)] border-t-[var(--color-primary-300)] bg-[color-mix(in_srgb,var(--color-ink-200)_84%,transparent)] p-5 shadow-[6px_6px_0_rgba(56,212,240,0.10)] sm:p-7">
            <div className="max-w-3xl">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--color-primary-300)]">// legal</div>
              <h1 className="mt-3 text-3xl font-black tracking-[-0.01em] text-[var(--color-txt-1)] md:text-5xl">{title}</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--color-txt-2)]">{intro}</p>
              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-txt-3)]">{lastUpdated}</p>
            </div>
          </div>

          <div className="grid gap-4 pb-12">
            {sections.map((section, index) => (
              <section key={section.title} className="border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-200)_86%,transparent)] p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-primary-300)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-lg font-bold text-[var(--color-txt-1)]">{legalTitle(section.title)}</h2>
                </div>
                <div className="grid max-w-4xl gap-3"><LegalParagraphs text={section.text} /></div>
              </section>
            ))}
          </div>
        </main>
      </div>
    </>
  );
}

function NavLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="px-3 py-2 font-display text-sm font-semibold text-[var(--color-txt-3)] no-underline transition hover:bg-[color-mix(in_srgb,var(--color-primary-300)_8%,transparent)] hover:text-[var(--color-txt-1)]"
    >
      {label}
    </Link>
  );
}

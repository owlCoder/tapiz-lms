import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Activity, Container, FileText, Moon, Server, Shield, Sun } from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";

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

export function LegalPageScaffold({
  canonical,
  title,
  intro,
  sections,
  lastUpdated,
  backLabel,
}: {
  canonical: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
  backLabel: string;
}) {
  const { theme, setTheme } = useTheme();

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
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-000)_78%,transparent)] backdrop-blur-2xl">
          <Container size="lg" className="flex min-h-18 items-center justify-between gap-4 py-2">
            <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
              <img src="/icon.svg" alt="Tapiz" className="h-10 w-10 shrink-0" />
              <span>
                <span className="block text-lg font-black tracking-[-0.02em] text-[var(--color-txt-1)]">Tapiz LMS</span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitcher variant="full" />
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
                className="grid h-10 w-10 place-items-center border-none bg-transparent text-[var(--color-txt-2)] transition hover:text-[var(--color-primary-300)]"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </Container>
        </header>

        <Container size="lg" className="py-12">
          <div className="mb-8 grid gap-6 border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-200)_84%,transparent)] p-5 shadow-[8px_8px_0_rgba(56,212,240,0.10)] sm:p-7 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="max-w-3xl">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--color-primary-300)]">// legal</div>
              <h1 className="mt-3 text-4xl font-black tracking-[-0.015em] text-[var(--color-txt-1)] md:text-5xl">{title}</h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--color-txt-2)]">{intro}</p>
              <p className="mt-4 font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-txt-3)]">{lastUpdated}</p>
              <Link
                to="/"
                className="mt-5 inline-flex border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-300)_70%,transparent)] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-2)] no-underline transition hover:border-[var(--color-primary-300)] hover:text-[var(--color-primary-300)]"
              >
                {backLabel}
              </Link>
            </div>
            <aside className="border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-100)_84%,transparent)] p-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--color-txt-4)]">Trust center</p>
              <div className="mt-4 grid gap-2">
                <TrustLink to="/status" icon={<Server size={14} />} label="Status sistema" />
                <TrustLink to="/changelog" icon={<Activity size={14} />} label="Istorija izmena" />
                <TrustLink to="/privacy-policy" icon={<Shield size={14} />} label="Privatnost" />
                <TrustLink to="/terms-of-service" icon={<FileText size={14} />} label="Uslovi" />
              </div>
            </aside>
          </div>

          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            {["Minimalni podaci", "Kontrolisan pristup", "Javni status"].map((item) => (
              <div key={item} className="border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-200)_72%,transparent)] p-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)]">
                {item}
              </div>
            ))}
          </div>

          <div className="grid gap-5 pb-12">
            {sections.map((section, index) => (
              <section key={section.title} className="border border-[var(--color-border)] border-t-[var(--color-primary-300)] bg-[color-mix(in_srgb,var(--color-ink-200)_86%,transparent)] p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-3">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-primary-300)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-lg font-bold text-[var(--color-txt-1)]">{section.title}</h2>
                </div>
                <div className="grid gap-3"><LegalParagraphs text={section.text} /></div>
              </section>
            ))}
          </div>
        </Container>
      </div>
    </>
  );
}

function TrustLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-200)_90%,transparent)] px-3 py-2 text-xs font-semibold text-[var(--color-txt-2)] no-underline transition hover:border-[var(--color-primary-300)] hover:text-[var(--color-primary-300)]"
    >
      <span className="text-[var(--color-primary-300)]">{icon}</span>
      {label}
    </Link>
  );
}

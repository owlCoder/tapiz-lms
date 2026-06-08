import { Link } from "react-router-dom";
import { Container, SectionCard, Button, Moon, Sun } from "@tapizlabs/ui";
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
      <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-txt-1)]">
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-000)_86%,transparent)] backdrop-blur-2xl">
          <Container size="lg" className="flex min-h-18 items-center justify-between gap-4 py-2">
            <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
              <img src="/icon.svg" alt="Tapiz" className="h-10 w-10 shrink-0" />
              <span>
                <span className="block text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitcher variant="full" />
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
                className="grid h-10 w-10 place-items-center border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-100)_88%,transparent)] text-[var(--color-txt-2)] transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-txt-1)]"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </Container>
        </header>

        <Container size="lg" className="py-12">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <div className="kicker">// legal</div>
              <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)] md:text-5xl">{title}</h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--color-txt-2)]">{intro}</p>
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-txt-3)]">{lastUpdated}</p>
            </div>
            <Button variant="secondary" onClick={() => { window.location.href = "/"; }}>
              {backLabel}
            </Button>
          </div>

          <div className="grid gap-5 pb-12">
            {sections.map((section) => (
              <SectionCard key={section.title} title={section.title} className="border-[var(--color-border)]">
                <div className="grid gap-3"><LegalParagraphs text={section.text} /></div>
              </SectionCard>
            ))}
          </div>
        </Container>
      </div>
    </>
  );
}

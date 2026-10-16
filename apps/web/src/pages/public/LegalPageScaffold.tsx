import { useLayoutEffect } from "react";
import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { InfoPageHero, InfoPageShell } from "./info/InfoPageShell";

export type LegalSection = { title: string; text: string };

function LegalParagraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n/).filter(Boolean).map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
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
}: {
  canonical: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
  backLabel?: string;
  /** Kept for existing callers; the shared info navbar labels itself. */
  labels?: unknown;
}) {
  const { t } = useNamespace("landing");

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [canonical]);

  return (
    <>
      <SEOHead title={title} description={intro} canonical={canonical} />
      <InfoPageShell>
        <InfoPageHero
          eyebrow={t("legal.eyebrow")}
          title={title}
          intro={intro}
          meta={<span className="ip-chip">{lastUpdated}</span>}
        />
        <section className="ip-body">
          <div className="lp-container ip-doc">
            <nav className="ip-toc" aria-label={t("legal.contents")}>
              <p className="ip-toc-title">{t("legal.contents")}</p>
              <ol>
                {sections.map((section, index) => (
                  <li key={section.title}>
                    <a href={`#section-${index + 1}`}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      {legalTitle(section.title)}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <article className="ip-article">
              {sections.map((section, index) => (
                <section key={section.title} id={`section-${index + 1}`} className="ip-section">
                  <h2>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {legalTitle(section.title)}
                  </h2>
                  <LegalParagraphs text={section.text} />
                </section>
              ))}
            </article>
          </div>
        </section>
      </InfoPageShell>
    </>
  );
}

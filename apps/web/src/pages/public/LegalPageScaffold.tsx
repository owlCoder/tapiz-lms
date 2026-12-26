import { useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, FileText, Mail, Rows3 as List, Scale, Shield } from "@tapizlabs/ui";
import { BRAND } from "../../config/brand";
import { useNamespace } from "../../i18n/useNamespace";
import { PageHero, SiteLayout } from "../../features/landing";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import "../../features/landing/styles/documents.css";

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
  canonical: "/privacy-policy" | "/terms-of-service";
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
}) {
  const { t } = useNamespace("landing");
  const isPrivacy = canonical === "/privacy-policy";

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [canonical]);

  return (
    <SiteLayout>
      <SEOHead title={title} description={intro} canonical={canonical} />
      <PageHero
        icon={isPrivacy ? <Shield size={13} /> : <Scale size={13} />}
        eyebrow={t("legal.eyebrow")}
        title={title}
        intro={intro}
        aside={(
          <ul className="site-hero__list">
            <li><Calendar size={18} aria-hidden="true" />{lastUpdated}</li>
            <li><List size={18} aria-hidden="true" />{t("legal.sections", { value: sections.length })}</li>
            <li>
              <FileText size={18} aria-hidden="true" />
              <Link to={isPrivacy ? "/terms-of-service" : "/privacy-policy"}>
                {isPrivacy ? t("footer.terms") : t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Mail size={18} aria-hidden="true" />
              <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
            </li>
          </ul>
        )}
      />
      <section className="site-wrap site-section doc">
        <nav className="doc-toc" aria-label={t("legal.contents")}>
          <p>
            <List size={16} aria-hidden="true" />
            {t("legal.contents")}
          </p>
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
        <article className="doc-article">
          {sections.map((section, index) => (
            <section key={section.title} id={`section-${index + 1}`}>
              <h2>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {legalTitle(section.title)}
              </h2>
              <LegalParagraphs text={section.text} />
            </section>
          ))}
        </article>
      </section>
    </SiteLayout>
  );
}

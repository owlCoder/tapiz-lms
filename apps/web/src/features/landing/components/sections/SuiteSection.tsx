import { FileText, FormIcon, Presentation } from "@tapizlabs/ui";
import type { ComponentType } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";

type SuiteKey = "forms" | "docs" | "decks";

type SuiteEntry = {
  key: SuiteKey;
  Icon: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
};

/*
 * Built-in productivity suite (Forms / Docs / Decks). Deliberately separate
 * from EcosystemSection: those are standalone products on their own domains,
 * these three live inside the LMS itself and unlock on the Campus plan, so
 * each card carries the plan badge rather than an external link.
 *
 * Highlight bullets come from the locale as an array (same `returnObjects`
 * pattern FAQSection uses for its items) so translators can adjust the
 * count per language without touching this file.
 */
const SUITE_ENTRIES: SuiteEntry[] = [
  { key: "forms", Icon: FormIcon },
  { key: "docs", Icon: FileText },
  { key: "decks", Icon: Presentation },
];

export function SuiteSection() {
  const { t } = useNamespace("landing");

  return (
    <section id="suite" className="lp-section lp-suite-section">
      <HandDrawnMark variant="underline" className="lp-section-mark lp-suite-mark" rotation={-2} />
      <ThematicBgGlyphs sectionClass="lp-suite" />
      <div className="lp-container">
        <SectionHeader
          eyebrow={t("suite.kicker")}
          title={t("suite.headline")}
          description={t("suite.description")}
        />

        <div className="lp-suite-grid">
          {SUITE_ENTRIES.map(({ key, Icon }) => {
            const points = t(`suite.items.${key}.points`, { returnObjects: true }) as string[];

            return (
              <article key={key} className="lp-suite-card">
                <span className="lp-suite-card-top">
                  <span className="lp-suite-card-icon" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className="lp-suite-badge">{t("suite.planBadge")}</span>
                </span>

                <h3 className="lp-suite-card-name">{t(`suite.items.${key}.name`)}</h3>
                <p className="lp-suite-card-tagline">{t(`suite.items.${key}.tagline`)}</p>
                <p className="lp-suite-card-body">{t(`suite.items.${key}.body`)}</p>

                <ul className="lp-suite-points">
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="lp-suite-footnote">{t("suite.footnote")}</p>
      </div>
    </section>
  );
}

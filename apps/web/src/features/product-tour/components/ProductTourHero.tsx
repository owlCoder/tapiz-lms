import { useNamespace } from "../../../i18n/useNamespace";
import { Eyebrow } from "../../landing/components/primitives/Eyebrow";
import { ThematicBgGlyphs } from "../../landing/components/primitives/ThematicGlyphs";

const STAT_KEYS = ["roles", "screens", "setup"] as const;

export function ProductTourHero() {
  const { t } = useNamespace("productTour");

  return (
    <section className="lp-integration-hero lp-tour-hero">
      <ThematicBgGlyphs sectionClass="lp-tour-hero" />
      <div className="lp-container">
        <Eyebrow>{t("hero.pill")}</Eyebrow>
        <h1>{t("hero.title")}</h1>
        <p>{t("hero.description")}</p>

        <dl className="lp-tour-hero-stats">
          {STAT_KEYS.map((key) => (
            <div key={key} className="lp-tour-hero-stat">
              <dt>{t(`hero.stats.${key}.value`)}</dt>
              <dd>{t(`hero.stats.${key}.label`)}</dd>
            </div>
          ))}
        </dl>

        <p className="lp-tour-hero-note">{t("hero.note")}</p>
      </div>
    </section>
  );
}

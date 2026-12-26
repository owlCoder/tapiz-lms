import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { LandingButton } from "../../landing/components/primitives/LandingButton";
import { ThematicBgGlyphs } from "../../landing/components/primitives/ThematicGlyphs";
import { useAuthTarget } from "../../landing/hooks/useAuthTarget";

export function ProductTourCta() {
  const { t } = useNamespace("productTour");
  const authTarget = useAuthTarget();
  const points = t("cta.points", { returnObjects: true }) as string[];

  return (
    <section className="lp-section lp-tour-cta-section">
      <span className="lp-tour-cta-aurora" aria-hidden="true" />
      <ThematicBgGlyphs sectionClass="lp-tour-cta" />
      <div className="lp-container lp-tour-cta-inner">
        <span className="lp-tour-cta-eyebrow">{t("cta.eyebrow")}</span>
        <h2>{t("cta.title")}</h2>
        <p>{t("cta.description")}</p>

        <div className="lp-integration-hero-actions">
          <LandingButton href={authTarget.primaryHref}>{t("cta.primary")}</LandingButton>
          <LandingButton href="mailto:support@stative.nl" variant="secondary">{t("cta.secondary")}</LandingButton>
        </div>

        <ul className="lp-tour-cta-points">
          {points.map((point) => (
            <li key={point}>
              <Check size={14} aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

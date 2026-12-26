import { useNamespace } from "../../../i18n/useNamespace";
import { Eyebrow } from "../../landing/components/primitives/Eyebrow";
import { LandingButton } from "../../landing/components/primitives/LandingButton";

export function IntegrationHero() {
  const { t } = useNamespace("integration");

  return (
    <section className="lp-integration-hero">
      <div className="lp-container">
        <Eyebrow>{t("hero.pill")}</Eyebrow>
        <h1>{t("hero.title")}</h1>
        <p>{t("hero.description")}</p>
        <div className="lp-integration-hero-actions">
          <LandingButton href="https://tapizlms.vercel.app">{t("hero.tryFreeCta")}</LandingButton>
          <LandingButton href="mailto:support@stative.nl" variant="secondary">{t("hero.contactCta")}</LandingButton>
        </div>
      </div>
    </section>
  );
}

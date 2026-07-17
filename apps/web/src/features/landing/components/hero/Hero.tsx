import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { GooglePlayButton } from "../primitives/GooglePlayButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { HeroVisual } from "./HeroVisual";
import { HeroBackdrop } from "./HeroBackdrop";

export function Hero() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();

  return (
    <section className="lp-hero">
      <div className="lp-hero-mesh">
        <HeroBackdrop />
        <div className="lp-hero-copy">
          <h1>
            {t("hero.headlinePrefix")} <mark>{t("hero.headlineHighlight")}</mark> {t("hero.headlineSuffix")}
          </h1>
          <p>{t("hero.description")}</p>

          <div className="lp-hero-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <GooglePlayButton label={t("hero.ctaPlayStore")} />
          </div>
        </div>
      </div>

      <HeroVisual />
    </section>
  );
}

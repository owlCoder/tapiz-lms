import { Check, Layers, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { GooglePlayButton } from "../primitives/GooglePlayButton";
import { HeroCosmos } from "./HeroCosmos";

type HeroCard = {
  stat: string;
  statLabel: string;
  title: string;
  body: string;
  points: string[];
  ctaLabel: string;
};

// two supporting cards echo the "one ecosystem, one login" story with their own CTA
const SIDE_CARDS = [
  { icon: Layers, href: "#ecosystem" },
  { icon: UserPlus, href: "#pricing" },
] as const;

export function Hero() {
  const { t } = useNamespace("landing");
  const cards = t("hero.cards", { returnObjects: true }) as HeroCard[];

  return (
    <section className="lp-hero">
      {/* one interactive cosmos field spans the whole hero, sliced by the panel gaps */}
      <HeroCosmos />

      <div className="lp-hero-split">
        {/* panel 1 (3/5) — big headline top, description + CTA bottom */}
        <article className="lp-hero-panel lp-hero-panel-main">
          <div className="lp-hero-copy-top">
            <span className="lp-hero-eyebrow">{t("hero.badge")}</span>
            <h1>
              {t("hero.headlinePrefix")} <mark>{t("hero.headlineHighlight")}</mark> {t("hero.headlineSuffix")}
            </h1>
          </div>
          <div className="lp-hero-copy-bottom">
            <p>{t("hero.description")}</p>
            <div className="lp-hero-actions">
              <LandingButton href="/integration">{t("hero.ctaIntegration")}</LandingButton>
              <GooglePlayButton label={t("hero.ctaPlayStore")} />
            </div>
          </div>
        </article>

        {/* panels 2 & 3 (1/5 each) — icon chip → title → body → ghost CTA at bottom */}
        {SIDE_CARDS.map(({ icon: Icon, href }, index) => {
          const card = cards?.[index];
          if (!card) return null;
          return (
            <article key={card.title} className="lp-hero-panel lp-hero-panel-side">
              <div className="lp-hero-side-top">
                <div className="lp-hero-side-head">
                  <span className="lp-hero-side-chip">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div className="lp-hero-side-stat">
                    <span className="lp-hero-side-stat-number">{card.stat}</span>
                    <span className="lp-hero-side-stat-label">{card.statLabel}</span>
                  </div>
                </div>
                <strong>{card.title}</strong>
                <span className="lp-hero-side-body">{card.body}</span>
                <ul className="lp-hero-side-points">
                  {card.points.map((point) => (
                    <li key={point}>
                      <Check size={13} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <LandingButton href={href} variant="secondary" className="lp-hero-side-cta">
                {card.ctaLabel}
              </LandingButton>
            </article>
          );
        })}
      </div>
    </section>
  );
}

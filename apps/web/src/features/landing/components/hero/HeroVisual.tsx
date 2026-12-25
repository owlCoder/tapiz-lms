import { Link } from "react-router-dom";
import { Check, FileText, Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { HeroPhone } from "./HeroPhone";

/**
 * Right side of the hero: an accent card holding the app on a phone, with floating glass cards
 * around it. Everything is decorative except the play button, which opens the product tour.
 */
export function HeroVisual() {
  const { t } = useNamespace("landing");

  return (
    <div className="lp-hero-visual">
      <div className="lp-hero-card">
        <HeroPhone />
      </div>

      <div className="lp-hero-chip lp-hero-chip-1" aria-hidden="true">
        <span className="lp-hero-check lp-hero-check-accent"><Check size={12} /></span>
        {t("hero.visual.chipAttendance")}
      </div>
      <div className="lp-hero-chip lp-hero-chip-2" aria-hidden="true">
        <span className="lp-hero-check lp-hero-check-ink"><Check size={12} /></span>
        {t("hero.visual.chipMaterial")}
      </div>

      <div className="lp-hero-glass lp-hero-stat" aria-hidden="true">
        <span className="lp-hero-stat-kicker">{t("hero.visual.statKicker")}</span>
        <strong>95%</strong>
        <span>{t("hero.visual.statCaption")}</span>
      </div>

      <div className="lp-hero-glass lp-hero-score" aria-hidden="true">
        <span className="lp-hero-score-thumb"><FileText size={26} /></span>
        <span className="lp-hero-score-body">
          <span>{t("hero.visual.scoreTitle")}</span>
          <strong>72<small>/100</small></strong>
          <em>{t("hero.visual.scoreBadge")}</em>
        </span>
      </div>

      <Link to="/product-tour" className="lp-hero-play" aria-label={t("hero.tour")}>
        <Play size={20} aria-hidden="true" />
      </Link>
    </div>
  );
}

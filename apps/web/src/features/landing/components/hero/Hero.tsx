import type { CSSProperties } from "react";
import { Check, CheckCircle, QrCode, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { GooglePlayButton } from "../primitives/GooglePlayButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";

type Metric = { value: string; label: string };
type Stat = { label: string; value: string };

const CHART_BARS = [38, 54, 47, 66, 58, 82, 92];

function HeroWindow() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Stat[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="lp-hero-visual">
      <div className="lp-hero-window" aria-label={t("hero.mockup.workspace")}>
        <div className="lp-hw-bar">
          <span className="lp-hw-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="lp-hw-title">{t("hero.mockup.workspace")}</span>
          <span className="lp-hw-live">{t("hero.mockup.live")}</span>
        </div>

        <div className="lp-hw-body">
          <div className="lp-hw-kpis">
            {stats.map((stat) => (
              <div key={stat.label} className="lp-hw-kpi">
                <small>{stat.label}</small>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>

          <div className="lp-hw-panel">
            <div className="lp-hw-panel-head">
              <span>{t("hero.mockup.attendanceTrend")}</span>
              <span>{t("hero.mockup.qrSession")}</span>
            </div>
            <div className="lp-hw-chart" aria-hidden="true">
              {CHART_BARS.map((height, index) => (
                <i key={index} style={{ height: `${height}%`, animationDelay: `${index * 70}ms` } as CSSProperties} />
              ))}
            </div>
          </div>

          <div className="lp-hw-feed">
            {activities.slice(0, 3).map((activity) => (
              <div key={activity} className="lp-hw-feed-row">
                <CheckCircle size={14} />
                <span>{activity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="lp-hero-chip is-tl"><QrCode size={15} />{t("hero.chips.qr")}</div>
      <div className="lp-hero-chip is-br"><Shield size={15} />{t("hero.chips.security")}</div>
    </div>
  );
}

export function Hero() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const trustPoints = [t("hero.trustPoints.operations"), t("hero.trustPoints.security"), t("hero.trustPoints.rollout")];

  return (
    <section className="lp-hero">
      <div className="lp-hero-bg" aria-hidden="true">
        <span className="lp-orb lp-orb-a" />
        <span className="lp-orb lp-orb-b" />
      </div>

      <div className="lp-container lp-hero-inner">
        <div className="lp-hero-copy">
          <span className="lp-hero-badge"><span aria-hidden="true" />{t("hero.badge")}</span>
          <h1>{t("hero.headline")}</h1>
          <p>{t("hero.description")}</p>

          <div className="lp-hero-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href="#product" variant="secondary">{t("navbar.product")}</LandingButton>
            <GooglePlayButton label={t("hero.ctaPlayStore")} />
          </div>

          <div className="lp-hero-stats">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>

          <div className="lp-hero-trust">
            {trustPoints.map((point) => <span key={point}><Check size={13} />{point}</span>)}
          </div>
        </div>

        <HeroWindow />
      </div>
    </section>
  );
}

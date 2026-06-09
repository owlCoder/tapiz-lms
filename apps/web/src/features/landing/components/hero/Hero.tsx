import { BarChart, Check, CheckCircle, QrCode, Shield, Table, UserCheck } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { Eyebrow } from "../primitives/Eyebrow";
import { useAuthTarget } from "../../hooks/useAuthTarget";

type Metric = { value: string; label: string; description?: string };

function HeroSignalBoard() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Metric[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="lp-signal-board" aria-label="Tapiz live campus signal preview">
      <div className="lp-signal-shell">
        <div className="lp-signal-topline">
          <span>{t("hero.mockup.commandCenter")}</span>
          <b>{t("hero.mockup.live")}</b>
        </div>

        <div className="lp-signal-map" aria-hidden="true">
          <span className="lp-signal-ring is-one" />
          <span className="lp-signal-ring is-two" />
          <span className="lp-signal-ring is-three" />
          <div className="lp-signal-core">
            <QrCode size={38} />
            <strong>QR</strong>
            <small>30s</small>
          </div>
          <div className="lp-signal-node is-a"><UserCheck size={18} /><span>{stats[0]?.value ?? "92%"}</span></div>
          <div className="lp-signal-node is-b"><Table size={18} /><span>{stats[2]?.value ?? "1.284"}</span></div>
          <div className="lp-signal-node is-c"><Shield size={18} /><span>2FA</span></div>
          <div className="lp-signal-node is-d"><BarChart size={18} /><span>LIVE</span></div>
        </div>

        <div className="lp-signal-rail">
          {activities.slice(0, 3).map((activity, index) => (
            <div key={activity}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{activity}</p>
              <CheckCircle size={14} />
            </div>
          ))}
        </div>
      </div>

      <div className="lp-signal-sidecard is-left">
        <small>{t("hero.mockup.scanReady")}</small>
        <strong>{t("features.security.qr.title")}</strong>
      </div>
      <div className="lp-signal-sidecard is-right">
        <small>{t("features.assistants.analytics.label")}</small>
        <strong>{t("features.assistants.analytics.title")}</strong>
      </div>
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
      <div className="lp-hero-grid" aria-hidden="true" />
      <div className="lp-orb lp-orb-a" aria-hidden="true" />
      <div className="lp-orb lp-orb-b" aria-hidden="true" />

      <div className="lp-container lp-hero-layout">
        <div className="lp-hero-copy">
          <div className="lp-hero-badge"><span />{t("hero.badge")}</div>
          <Eyebrow>{t("hero.subtitle")}</Eyebrow>
          <h1>{t("hero.headline")}</h1>
          <p>{t("hero.description")}</p>
          <div className="lp-hero-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href="#product" variant="secondary">{t("navbar.sections.product")}</LandingButton>
          </div>
          <div className="lp-hero-stats">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
          <div className="lp-trust-strip">
            {trustPoints.map((point) => <span key={point}><Check size={13} />{point}</span>)}
          </div>
        </div>
        <HeroSignalBoard />
      </div>
    </section>
  );
}

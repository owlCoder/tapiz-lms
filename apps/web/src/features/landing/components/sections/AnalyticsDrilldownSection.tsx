import { useState } from "react";
import { BarChart } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

type AnalyticsPanel = { label: string; value: string; title: string; bars: number[]; insight: string };

export function AnalyticsDrilldownSection() {
  const { t } = useNamespace("landing");
  const panels = t("analyticsLab.panels", { returnObjects: true }) as AnalyticsPanel[];
  const [active, setActive] = useState(0);
  const panel = panels[active] ?? panels[0];

  return (
    <section className="lp-section lp-analytics-lab-section">
      <div className="lp-container lp-analytics-layout">
        <div className="lp-analytics-copy">
          <SectionHeader eyebrow={t("analyticsLab.eyebrow")} title={t("analyticsLab.title")} description={t("analyticsLab.description")} />
          <div className="lp-analytics-switcher">
            {panels.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>
        </div>
        <article className="lp-analytics-card">
          <div className="lp-analytics-card-head"><BarChart size={18} /><span>{panel.title}</span></div>
          <div className="lp-analytics-bars" aria-hidden="true">
            {panel.bars.map((height, index) => <i key={`${panel.label}-${index}`} style={{ height: `${height}%` }} />)}
          </div>
          <div className="lp-analytics-insight">
            <small>{t("analyticsLab.insightLabel")}</small>
            <p>{panel.insight}</p>
          </div>
        </article>
      </div>
    </section>
  );
}

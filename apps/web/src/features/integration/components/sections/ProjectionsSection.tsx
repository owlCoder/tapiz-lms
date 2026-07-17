import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { StatGrid } from "../primitives/StatGrid";
import { IntegrationTable } from "../primitives/IntegrationTable";
import { IntegrationCta } from "../primitives/IntegrationCta";
import { AdoptionCurveChart } from "../charts";

type Stat = { value: string; label: string };
type ComparisonRow = { metric: string; before: string; after: string };
type TimelineItem = { when: string; what: string; body: string };

export function ProjectionsSection() {
  const { t } = useNamespace("integration");
  const monthly = t("projections.monthly", { returnObjects: true }) as Stat[];
  const comparisonRows = t("projections.comparison.rows", { returnObjects: true }) as ComparisonRow[];
  const timeline = t("projections.growthTimeline", { returnObjects: true }) as TimelineItem[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("projections.pill")} title={t("projections.title")} description={t("projections.description")} align="center" />

      <h2>{t("projections.chart.title")}</h2>
      <p className="lp-integration-footnote">{t("projections.chart.assumptions")}</p>
      <div className="lp-integration-chart-wrap">
        <AdoptionCurveChart
          ariaLabel={t("projections.chart.ariaLabel")}
          month1={t("projections.chart.month1")}
          month3={t("projections.chart.month3")}
          month6={t("projections.chart.month6")}
          month9={t("projections.chart.month9")}
          month12={t("projections.chart.month12")}
          month1Tooltip={t("projections.chart.month1Tooltip")}
          month3Tooltip={t("projections.chart.month3Tooltip")}
          month6Tooltip={t("projections.chart.month6Tooltip")}
          month9Tooltip={t("projections.chart.month9Tooltip")}
          month12Tooltip={t("projections.chart.month12Tooltip")}
          peakLabel={t("projections.chart.peakLabel")}
          footnote={t("projections.chart.footnote")}
        />
      </div>

      <h2>{t("projections.monthlyTitle")}</h2>
      <StatGrid stats={monthly} />

      <h2>{t("projections.comparisonTitle")}</h2>
      <IntegrationTable
        headers={[t("projections.comparison.headers.metric"), t("projections.comparison.headers.before"), t("projections.comparison.headers.after")]}
        rows={comparisonRows.map((row) => ({ cells: [row.metric, row.before, row.after] }))}
      />

      <h2>{t("projections.growthTitle")}</h2>
      <p className="lp-integration-footnote">{t("projections.growthIntro")}</p>
      <ul className="lp-integration-timeline">
        {timeline.map((item) => (
          <li key={item.when}>
            <div className="lp-integration-timeline-when">{item.when}</div>
            <div className="lp-integration-timeline-what">{item.what}</div>
            <p>{item.body}</p>
          </li>
        ))}
      </ul>

      <div className="lp-integration-card is-muted">
        <p>{t("projections.disclaimer")}</p>
      </div>

      <IntegrationCta
        title={t("projections.cta.title")}
        description={t("projections.cta.description")}
        buttonLabel={t("projections.cta.buttonLabel")}
        href={t("projections.cta.href")}
      />
    </article>
  );
}

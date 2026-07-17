import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { StatGrid } from "../primitives/StatGrid";
import { IntegrationTable } from "../primitives/IntegrationTable";
import { IntegrationCta } from "../primitives/IntegrationCta";
import { AnnualCostChart, CumulativeCostChart } from "../charts";

type Stat = { value: string; label: string };
type BreakdownRow = { activity: string; without: string; with: string; saving: string };

export function SavingsSection() {
  const { t } = useNamespace("integration");
  const valueStats = t("savings.valueStats", { returnObjects: true }) as Stat[];
  const breakdownRows = t("savings.breakdown.rows", { returnObjects: true }) as BreakdownRow[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("savings.pill")} title={t("savings.title")} description={t("savings.description")} align="center" />

      <h2>{t("savings.annualChart.title")}</h2>
      <p className="lp-integration-footnote">{t("savings.annualChart.assumptions")}</p>
      <div className="lp-integration-chart-wrap">
        <AnnualCostChart
          ariaLabel={t("savings.annualChart.ariaLabel")}
          statusQuoLabel={t("savings.annualChart.statusQuoLabel")}
          statusQuoValue={t("savings.annualChart.statusQuoValue")}
          statusQuoTooltip={t("savings.annualChart.statusQuoTooltip")}
          moodleLabel={t("savings.annualChart.moodleLabel")}
          moodleValue={t("savings.annualChart.moodleValue")}
          moodleTooltip={t("savings.annualChart.moodleTooltip")}
          tapizLabel={t("savings.annualChart.tapizLabel")}
          tapizValue={t("savings.annualChart.tapizValue")}
          tapizTooltip={t("savings.annualChart.tapizTooltip")}
          axisLabel={t("savings.annualChart.axisLabel")}
        />
      </div>

      <h2>{t("savings.cumulativeChart.title")}</h2>
      <p className="lp-integration-footnote">{t("savings.cumulativeChart.assumptions")}</p>
      <div className="lp-integration-chart-wrap">
        <CumulativeCostChart
          ariaLabel={t("savings.cumulativeChart.ariaLabel")}
          moodleLegend={t("savings.cumulativeChart.moodleLegend")}
          tapizLegend={t("savings.cumulativeChart.tapizLegend")}
          moodleLabel={t("savings.cumulativeChart.moodleLabel")}
          tapizLabelText={t("savings.cumulativeChart.tapizLabelText")}
          footnote={t("savings.cumulativeChart.footnote")}
          year1={t("savings.cumulativeChart.year1")}
          year2={t("savings.cumulativeChart.year2")}
          year3={t("savings.cumulativeChart.year3")}
          moodleYear1Tooltip={t("savings.cumulativeChart.moodleYear1Tooltip")}
          moodleYear2Tooltip={t("savings.cumulativeChart.moodleYear2Tooltip")}
          moodleYear3Tooltip={t("savings.cumulativeChart.moodleYear3Tooltip")}
          tapizYear1Tooltip={t("savings.cumulativeChart.tapizYear1Tooltip")}
          tapizYear2Tooltip={t("savings.cumulativeChart.tapizYear2Tooltip")}
          tapizYear3Tooltip={t("savings.cumulativeChart.tapizYear3Tooltip")}
        />
      </div>

      <h2>{t("savings.valueTitle")}</h2>
      <StatGrid stats={valueStats} />
      <p className="lp-integration-footnote">{t("savings.valueFootnote")}</p>

      <h2>{t("savings.breakdownTitle")}</h2>
      <IntegrationTable
        headers={[
          t("savings.breakdown.headers.activity"),
          t("savings.breakdown.headers.without"),
          t("savings.breakdown.headers.with"),
          t("savings.breakdown.headers.saving"),
        ]}
        rows={breakdownRows.map((row) => ({ cells: [row.activity, row.without, row.with, row.saving] }))}
      />

      <IntegrationCta
        title={t("savings.cta.title")}
        description={t("savings.cta.description")}
        buttonLabel={t("savings.cta.buttonLabel")}
        href={t("savings.cta.href")}
      />
    </article>
  );
}

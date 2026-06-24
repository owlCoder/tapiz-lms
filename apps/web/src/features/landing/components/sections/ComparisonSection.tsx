import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

type WhyRow = { label: string; note: string };

const COMPARISON_VALUES: Array<Array<"yes" | "partial" | "no" | "fast">> = [
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["fast", "partial", "partial"],
];

function ComparisonValue({ value }: { value: "yes" | "partial" | "no" | "fast" }) {
  const { t } = useNamespace("landing");
  const labels = {
    yes: t("whyTapiz.legend.yes"),
    partial: t("whyTapiz.legend.partial"),
    no: t("whyTapiz.legend.no"),
    fast: "2 min",
  };
  return <span className={`lp-cmp-value is-${value}`}>{labels[value]}</span>;
}

export function ComparisonSection() {
  const { t } = useNamespace("landing");
  const rows = t("whyTapiz.rows", { returnObjects: true }) as WhyRow[];
  const columns = [t("whyTapiz.columns.tapiz"), t("whyTapiz.columns.old"), t("whyTapiz.columns.others")];
  const comparisonRows = rows.slice(0, 6);

  return (
    <section className="lp-section lp-comparison-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} align="center" />
        <div className="lp-comparison-table" role="table" aria-label={t("whyTapiz.headline")}>
          <div className="lp-cmp-head" role="row">
            <div role="columnheader">{t("whyTapiz.meta.capability")}</div>
            {columns.map((column, index) => <div key={column} className={index === 0 ? "is-tapiz" : ""} role="columnheader">{column}</div>)}
          </div>
          {comparisonRows.map((row, rowIndex) => (
            <div key={row.label} className="lp-cmp-row" role="row">
              <div className="lp-cmp-feature" role="cell">
                <strong>{row.label}</strong>
                <span>{row.note}</span>
              </div>
              {(COMPARISON_VALUES[rowIndex] ?? ["yes", "partial", "no"]).map((value, index) => (
                <div key={`${row.label}-${columns[index]}`} className={index === 0 ? "is-tapiz" : ""} role="cell">
                  <small>{columns[index]}</small>
                  <ComparisonValue value={value} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

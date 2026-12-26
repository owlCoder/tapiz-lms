type AnnualCostChartProps = {
  ariaLabel: string;
  statusQuoLabel: string;
  statusQuoValue: string;
  statusQuoTooltip: string;
  moodleLabel: string;
  moodleValue: string;
  moodleTooltip: string;
  tapizLabel: string;
  tapizValue: string;
  tapizTooltip: string;
  axisLabel: string;
};

export function AnnualCostChart({
  ariaLabel,
  statusQuoLabel,
  statusQuoValue,
  statusQuoTooltip,
  moodleLabel,
  moodleValue,
  moodleTooltip,
  tapizLabel,
  tapizValue,
  tapizTooltip,
  axisLabel,
}: AnnualCostChartProps) {
  return (
    <svg viewBox="0 0 690 210" role="img" aria-label={ariaLabel} className="lp-integration-chart">
      <line x1="170" y1="20" x2="170" y2="180" stroke="var(--color-border)" strokeWidth="1" />
      <line x1="170" y1="180" x2="620" y2="180" stroke="var(--color-border-hi)" strokeWidth="1" />
      <g fontFamily="'Inter Variable', system-ui, sans-serif">
        <text x="160" y="49" textAnchor="end" fontSize="12" fill="var(--color-txt-2)">{statusQuoLabel}</text>
        <rect x="170" y="34" width="420" height="22" rx="4" fill="var(--color-txt-3)"><title>{statusQuoTooltip}</title></rect>
        <text x="598" y="49" fontSize="12.5" fontWeight="700" fill="var(--color-txt-1)">{statusQuoValue}</text>

        <text x="160" y="104" textAnchor="end" fontSize="12" fill="var(--color-txt-2)">{moodleLabel}</text>
        <rect x="170" y="89" width="280" height="22" rx="4" fill="var(--color-signal-400)"><title>{moodleTooltip}</title></rect>
        <text x="458" y="104" fontSize="12.5" fontWeight="700" fill="var(--color-txt-1)">{moodleValue}</text>

        <text x="160" y="159" textAnchor="end" fontSize="12" fill="var(--color-txt-2)">{tapizLabel}</text>
        <rect x="170" y="144" width="76" height="22" rx="4" fill="var(--color-txt-1)"><title>{tapizTooltip}</title></rect>
        <text x="254" y="159" fontSize="12.5" fontWeight="700" fill="var(--color-txt-1)">{tapizValue}</text>

        <text x="170" y="198" fontSize="10" fill="var(--color-txt-2)">0</text>
        <text x="590" y="198" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">{axisLabel}</text>
      </g>
    </svg>
  );
}

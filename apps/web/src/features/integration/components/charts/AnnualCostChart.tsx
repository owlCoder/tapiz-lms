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
    <svg viewBox="0 0 660 210" role="img" aria-label={ariaLabel} className="lp-integration-chart">
      <line x1="170" y1="20" x2="170" y2="180" stroke="var(--lp-border)" strokeWidth="1" />
      <line x1="170" y1="180" x2="620" y2="180" stroke="var(--lp-border-hi)" strokeWidth="1" />
      <g fontFamily="'Inter Variable', system-ui, sans-serif">
        <text x="160" y="49" textAnchor="end" fontSize="12" fill="var(--lp-muted)">{statusQuoLabel}</text>
        <rect x="170" y="34" width="420" height="22" rx="4" fill="var(--lp-muted-2)"><title>{statusQuoTooltip}</title></rect>
        <text x="598" y="49" fontSize="12.5" fontWeight="700" fill="var(--lp-text)">{statusQuoValue}</text>

        <text x="160" y="104" textAnchor="end" fontSize="12" fill="var(--lp-muted)">{moodleLabel}</text>
        <rect x="170" y="89" width="280" height="22" rx="4" fill="var(--lp-orange-deep)"><title>{moodleTooltip}</title></rect>
        <text x="458" y="104" fontSize="12.5" fontWeight="700" fill="var(--lp-text)">{moodleValue}</text>

        <text x="160" y="159" textAnchor="end" fontSize="12" fill="var(--lp-muted)">{tapizLabel}</text>
        <rect x="170" y="144" width="76" height="22" rx="4" fill="var(--lp-purple)"><title>{tapizTooltip}</title></rect>
        <text x="254" y="159" fontSize="12.5" fontWeight="700" fill="var(--lp-text)">{tapizValue}</text>

        <text x="170" y="198" fontSize="10" fill="var(--lp-muted)">0</text>
        <text x="590" y="198" textAnchor="end" fontSize="10" fill="var(--lp-muted)">{axisLabel}</text>
      </g>
    </svg>
  );
}

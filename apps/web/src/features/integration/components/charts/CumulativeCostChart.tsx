type CumulativeCostChartProps = {
  ariaLabel: string;
  moodleLegend: string;
  tapizLegend: string;
  moodleLabel: string;
  tapizLabelText: string;
  footnote: string;
  year1: string;
  year2: string;
  year3: string;
  moodleYear1Tooltip: string;
  moodleYear2Tooltip: string;
  moodleYear3Tooltip: string;
  tapizYear1Tooltip: string;
  tapizYear2Tooltip: string;
  tapizYear3Tooltip: string;
};

export function CumulativeCostChart({
  ariaLabel,
  moodleLegend,
  tapizLegend,
  moodleLabel,
  tapizLabelText,
  footnote,
  year1,
  year2,
  year3,
  moodleYear1Tooltip,
  moodleYear2Tooltip,
  moodleYear3Tooltip,
  tapizYear1Tooltip,
  tapizYear2Tooltip,
  tapizYear3Tooltip,
}: CumulativeCostChartProps) {
  return (
    <svg viewBox="0 0 640 250" role="img" aria-label={ariaLabel} className="lp-integration-chart">
      <g fontFamily="'Inter Variable', system-ui, sans-serif">
        <line x1="70" y1="210" x2="560" y2="210" stroke="var(--color-border-hi)" />
        <line x1="70" y1="143" x2="560" y2="143" stroke="var(--color-border)" />
        <line x1="70" y1="76" x2="560" y2="76" stroke="var(--color-border)" />
        <text x="62" y="214" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">0</text>
        <text x="62" y="147" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">2 000</text>
        <text x="62" y="80" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">4 000</text>

        <text x="150" y="230" textAnchor="middle" fontSize="11" fill="var(--color-txt-2)">{year1}</text>
        <text x="330" y="230" textAnchor="middle" fontSize="11" fill="var(--color-txt-2)">{year2}</text>
        <text x="510" y="230" textAnchor="middle" fontSize="11" fill="var(--color-txt-2)">{year3}</text>

        <polyline points="150,133 330,74 510,14" fill="none" stroke="var(--color-signal-400)" strokeWidth="2" />
        <circle cx="150" cy="133" r="4" fill="var(--color-signal-400)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{moodleYear1Tooltip}</title></circle>
        <circle cx="330" cy="74" r="4" fill="var(--color-signal-400)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{moodleYear2Tooltip}</title></circle>
        <circle cx="510" cy="14" r="4" fill="var(--color-signal-400)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{moodleYear3Tooltip}</title></circle>
        <text x="520" y="18" fontSize="12" fontWeight="700" fill="var(--color-txt-1)">{moodleLabel}</text>

        <polyline points="150,194 330,177 510,161" fill="none" stroke="var(--color-txt-1)" strokeWidth="2" />
        <circle cx="150" cy="194" r="4" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{tapizYear1Tooltip}</title></circle>
        <circle cx="330" cy="177" r="4" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{tapizYear2Tooltip}</title></circle>
        <circle cx="510" cy="161" r="4" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{tapizYear3Tooltip}</title></circle>
        <text x="520" y="165" fontSize="12" fontWeight="700" fill="var(--color-txt-1)">{tapizLabelText}</text>

        <rect x="70" y="0" width="10" height="10" rx="2" fill="var(--color-signal-400)" /><text x="85" y="9" fontSize="10.5" fill="var(--color-txt-2)">{moodleLegend}</text>
        <rect x="210" y="0" width="10" height="10" rx="2" fill="var(--color-txt-1)" /><text x="225" y="9" fontSize="10.5" fill="var(--color-txt-2)">{tapizLegend}</text>
        <text x="70" y="246" fontSize="9.5" fill="var(--color-txt-2)">{footnote}</text>
      </g>
    </svg>
  );
}

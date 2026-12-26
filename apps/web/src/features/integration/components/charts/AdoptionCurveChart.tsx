type AdoptionCurveChartProps = {
  ariaLabel: string;
  month1: string;
  month3: string;
  month6: string;
  month9: string;
  month12: string;
  month1Tooltip: string;
  month3Tooltip: string;
  month6Tooltip: string;
  month9Tooltip: string;
  month12Tooltip: string;
  peakLabel: string;
  footnote: string;
};

export function AdoptionCurveChart({
  ariaLabel,
  month1,
  month3,
  month6,
  month9,
  month12,
  month1Tooltip,
  month3Tooltip,
  month6Tooltip,
  month9Tooltip,
  month12Tooltip,
  peakLabel,
  footnote,
}: AdoptionCurveChartProps) {
  return (
    <svg viewBox="0 0 640 260" role="img" aria-label={ariaLabel} className="lp-integration-chart">
      <defs>
        <linearGradient id="integrationGrowthFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-txt-1)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-txt-1)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <g fontFamily="'Inter Variable', system-ui, sans-serif">
        <line x1="60" y1="210" x2="600" y2="210" stroke="var(--color-border-hi)" />
        <line x1="60" y1="155" x2="600" y2="155" stroke="var(--color-border)" />
        <line x1="60" y1="100" x2="600" y2="100" stroke="var(--color-border)" />
        <line x1="60" y1="45" x2="600" y2="45" stroke="var(--color-border)" />
        <text x="52" y="214" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">0%</text>
        <text x="52" y="159" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">30%</text>
        <text x="52" y="104" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">60%</text>
        <text x="52" y="49" textAnchor="end" fontSize="10" fill="var(--color-txt-2)">90%</text>

        <polygon points="100,183 220,138 340,90 460,63 580,45 580,210 100,210" fill="url(#integrationGrowthFill)" />
        <polyline points="100,183 220,138 340,90 460,63 580,45" fill="none" stroke="var(--color-txt-1)" strokeWidth="2.5" />
        <circle cx="100" cy="183" r="4.5" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{month1Tooltip}</title></circle>
        <circle cx="220" cy="138" r="4.5" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{month3Tooltip}</title></circle>
        <circle cx="340" cy="90" r="4.5" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{month6Tooltip}</title></circle>
        <circle cx="460" cy="63" r="4.5" fill="var(--color-txt-1)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{month9Tooltip}</title></circle>
        <circle cx="580" cy="45" r="5.5" fill="var(--color-signal-400)" stroke="var(--color-ink-200)" strokeWidth="2"><title>{month12Tooltip}</title></circle>
        <text x="580" y="30" textAnchor="end" fontSize="13" fontWeight="800" fill="var(--color-txt-1)">{peakLabel}</text>

        <text x="100" y="235" textAnchor="middle" fontSize="10.5" fill="var(--color-txt-2)">{month1}</text>
        <text x="220" y="235" textAnchor="middle" fontSize="10.5" fill="var(--color-txt-2)">{month3}</text>
        <text x="340" y="235" textAnchor="middle" fontSize="10.5" fill="var(--color-txt-2)">{month6}</text>
        <text x="460" y="235" textAnchor="middle" fontSize="10.5" fill="var(--color-txt-2)">{month9}</text>
        <text x="580" y="235" textAnchor="middle" fontSize="10.5" fill="var(--color-txt-2)">{month12}</text>
        <text x="60" y="255" fontSize="9.5" fill="var(--color-txt-2)">{footnote}</text>
      </g>
    </svg>
  );
}

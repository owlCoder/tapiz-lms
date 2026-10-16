// Animated metric card displaying a label, value, and optional sub-label.
import { memo } from "react";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}

export const KpiCard = memo(function KpiCard({ label, value, sub, color }: Props) {
  return (
    <div className="tapiz-card p-5">
      <p className={`font-display text-[clamp(1.875rem,3vw,2.375rem)] font-semibold leading-none tracking-tight tabular-nums ${color}`}>{value}</p>
      <p className="mt-2 text-xs-plus font-semibold text-txt-2">{label}</p>
      {sub && <p className="mt-1 text-xs text-txt-3">{sub}</p>}
    </div>
  );
});

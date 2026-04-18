// Animated metric card displaying a label, value, and optional sub-label.
import { memo } from "react";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  delay?: number;
}

export const KpiCard = memo(function KpiCard({ label, value, sub, color, delay = 0 }: Props) {
  return (
    <div className="card card-hover text-center py-5" style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-700 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
});

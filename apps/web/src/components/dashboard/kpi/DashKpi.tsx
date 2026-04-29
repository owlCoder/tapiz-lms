import { SkeletonKpiCard } from "../../ui/skeleton/CardSkeletons";

export function DashKpi({ label, value, sub, color, icon, delay = 0, loading = false }: {
  label: string;
  value: string | null;
  sub?: string;
  color: string;
  icon: React.ReactNode;
  delay?: number;
  loading?: boolean;
}) {
  // Show the existing skeleton component when loading or no value
  if (loading || value === null) {
    return <SkeletonKpiCard delay={delay} />;
  }

  // Normal rendered card
  return (
    <div className="card card-hover text-center py-5" style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}>
      <div className={`flex justify-center mb-2 ${color} opacity-60`}>{icon}</div>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-700 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
}
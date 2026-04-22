export function DashKpi({ label, value, sub, color, icon, delay = 0 }: {
  label: string; value: string | null; sub?: string;
  color: string; icon: React.ReactNode; delay?: number;
}) {
  return (
    <div className="card card-hover text-center py-5" style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}>
      <div className={`flex justify-center mb-2 ${color} opacity-60`}>{icon}</div>
      {value === null
        ? <div className="h-9 w-16 mx-auto mb-1 skeleton rounded-lg" />
        : <p className={`text-3xl font-bold ${color}`}>{value}</p>
      }
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-700 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
}
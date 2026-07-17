type Stat = { value: string; label: string };

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="lp-integration-stat-grid">
      {stats.map((stat) => (
        <div key={stat.label} className="lp-integration-stat">
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
    </div>
  );
}

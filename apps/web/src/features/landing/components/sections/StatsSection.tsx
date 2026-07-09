import { useNamespace } from "../../../../i18n/useNamespace";

type Stat = { value: string; label: string };

export function StatsSection() {
  const { t } = useNamespace("landing");
  const stats = t("stats.items", { returnObjects: true }) as Stat[];

  return (
    <section className="lp-stats-section">
      <div className="lp-container lp-stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="lp-stat">
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

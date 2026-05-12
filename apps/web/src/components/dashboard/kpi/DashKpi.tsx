import { SkeletonKpiCard } from "../../ui/skeleton/CardSkeletons";

export function DashKpi({ label, value, sub, color, icon, delay = 0, loading = false }: {
  label: string;
  value: string | null;
  sub?: string;
  color?: string;
  icon: React.ReactNode;
  delay?: number;
  loading?: boolean;
}) {
  if (loading || value === null) {
    return <SkeletonKpiCard delay={delay} />;
  }

  return (
    <div
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        borderLeft: "3px solid var(--color-primary-300)",
        padding: "16px 18px",
        minHeight: 142,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        animation: "var(--animate-count-up)",
        animationDelay: `${delay}ms`,
      }}
    >
      <div className="kicker" style={{ color: "var(--color-txt-3)" }}>{label}</div>
      <div style={{
        fontFamily: "var(--font-display)",
        fontSize: 32,
        fontWeight: 700,
        letterSpacing: 0,
        lineHeight: 1,
        color: color === "text-warn" ? "var(--color-warn)" : color === "text-good" ? "var(--color-good)" : "var(--color-txt-1)",
        marginTop: 4,
      }}>{value}</div>
      {sub && (
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", marginTop: 4 }}>{sub}</div>
      )}
      <div style={{ marginTop: "auto", paddingTop: 8, color: "var(--color-primary-300)", opacity: 0.5 }}>{icon}</div>
    </div>
  );
}

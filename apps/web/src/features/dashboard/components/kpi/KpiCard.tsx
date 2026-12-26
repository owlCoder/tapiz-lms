import type { ReactNode } from "react";
import { Sparkline } from "../Sparkline";

interface DashboardKpiCardProps {
  label: string;
  value: string;
  sub?: string;
  spark: number[];
  color: string;
  icon?: ReactNode;
  /** `tone` overrides the direction color for metrics where growth is bad (e.g. students at risk). */
  trend?: { dir: "up" | "down" | "flat"; val: string; tone?: "good" | "warn" };
}

export function DashboardKpiCard({ label, value, sub, spark, color, icon, trend }: DashboardKpiCardProps) {
  const tone = color === "text-warn"
    ? "var(--color-warn)"
    : color === "text-good"
      ? "var(--color-good)"
      : "var(--color-primary-300)";
  const trendTone = trend?.tone ?? (trend?.dir === "up" ? "good" : trend?.dir === "down" ? "warn" : undefined);
  const trendStyle =
    trendTone === "good"
      ? { color: "var(--color-good)", border: "1px solid color-mix(in srgb, var(--color-good) 40%, transparent)", background: "color-mix(in srgb, var(--color-good) 8%, transparent)" }
      : trendTone === "warn"
      ? { color: "var(--color-warn)", border: "1px solid color-mix(in srgb, var(--color-warn) 40%, transparent)", background: "color-mix(in srgb, var(--color-warn) 8%, transparent)" }
      : {};

  return (
    <article className="tapiz-card tapiz-card-interactive flex flex-col p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-txt-3">{label}</span>
        {trend ? (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-3xs font-semibold ${!trendTone ? "text-txt-3" : ""}`} style={trendStyle}>
            {trend.val}
          </span>
        ) : icon ? (
          <span aria-hidden="true" className="text-txt-3 [&_svg]:size-4">{icon}</span>
        ) : null}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className={`text-3xl font-bold leading-none tracking-tight ${color}`}>{value}</div>
        <Sparkline data={spark} color={tone} />
      </div>
      {sub ? <div className="mt-1.5 text-xs text-txt-3">{sub}</div> : null}
    </article>
  );
}

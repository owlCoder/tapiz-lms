import type { ReactNode } from "react";
import { Sparkline } from "../Sparkline";

interface DashboardKpiCardProps {
  label: string;
  value: string;
  sub?: string;
  spark: number[];
  color: string;
  icon?: ReactNode;
  trend?: { dir: "up" | "down" | "flat"; val: string };
}

export function DashboardKpiCard({ label, value, sub, spark, color, icon, trend }: DashboardKpiCardProps) {
  const tone = color === "text-warn"
    ? "var(--color-warn)"
    : color === "text-good"
      ? "var(--color-good)"
      : "var(--color-primary-300)";
  const latest = spark[spark.length - 1] ?? 0;
  const maximum = Math.max(...spark, 1);
  const progress = Math.max(8, Math.min(100, Math.round((latest / maximum) * 100)));
  const trendStyle =
    trend?.dir === "up"
      ? { color: "var(--color-good)", border: "1px solid color-mix(in srgb, var(--color-good) 40%, transparent)", background: "color-mix(in srgb, var(--color-good) 8%, transparent)" }
      : trend?.dir === "down"
      ? { color: "var(--color-warn)", border: "1px solid color-mix(in srgb, var(--color-warn) 40%, transparent)", background: "color-mix(in srgb, var(--color-warn) 8%, transparent)" }
      : {};

  return (
    <article className="group relative isolate flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-300/30 hover:shadow-lg animate-fade-in-up">
      <div aria-hidden className="absolute -right-8 -top-8 -z-10 size-24 rounded-full bg-primary-300/8 blur-2xl transition-transform duration-300 group-hover:scale-125" />
      <div className="flex items-start justify-between gap-3">
        {icon ? (
          <span className="grid size-10 place-items-center rounded-xl bg-primary-300/10 text-primary-300">
            {icon}
          </span>
        ) : <span />}
        {trend && (
          <span className={`rounded-full text-3xs font-semibold inline-flex items-center gap-1 px-2 py-0.5 ${!trend?.dir || trend.dir === "flat" ? "text-txt-3" : ""}`} style={trendStyle}>
            {trend.val}
          </span>
        )}
      </div>
      <div className={`mt-5 font-display text-[clamp(2.125rem,3.6vw,2.875rem)] font-semibold leading-none tracking-tight ${color}`}>
        {value}
      </div>
      <div className="mt-1 text-xs-plus font-semibold text-txt-2">{label}</div>
      <div className="mt-3 flex items-end justify-between gap-3">
        {sub && <div className="text-xs leading-relaxed text-txt-4">{sub}</div>}
        <Sparkline
          data={spark}
          color={tone}
        />
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-ink-300">
        <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${progress}%`, background: tone }} />
      </div>
    </article>
  );
}

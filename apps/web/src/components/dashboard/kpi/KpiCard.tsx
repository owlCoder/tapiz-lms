import { Sparkline } from "../Sparkline";

interface DashboardKpiCardProps {
  label: string;
  value: string;
  sub?: string;
  spark: number[];
  color: string;
  trend?: { dir: "up" | "down" | "flat"; val: string };
}

export function DashboardKpiCard({ label, value, sub, spark, color, trend }: DashboardKpiCardProps) {
  const trendStyle =
    trend?.dir === "up"
      ? { color: "var(--color-good)", border: "1px solid color-mix(in srgb, var(--color-good) 40%, transparent)", background: "color-mix(in srgb, var(--color-good) 8%, transparent)" }
      : trend?.dir === "down"
      ? { color: "var(--color-warn)", border: "1px solid color-mix(in srgb, var(--color-warn) 40%, transparent)", background: "color-mix(in srgb, var(--color-warn) 8%, transparent)" }
      : {};

  return (
    <div className="bg-ink-200 border border-border p-5 flex flex-col gap-0 animate-fade-in-up">
      <div className="flex justify-between items-start gap-2">
        <div className="font-mono text-[10px] tracking-[.18em] uppercase text-txt-3 font-medium">{label}</div>
        {trend && (
          <span className={`font-mono text-[10px] inline-flex items-center gap-1 px-2 py-0.5 ${!trend?.dir || trend.dir === "flat" ? "text-txt-3" : ""}`} style={trendStyle}>
            {trend.val}
          </span>
        )}
      </div>
      <div className={`font-display text-[clamp(34px,3.6vw,46px)] font-semibold tracking-tight leading-none mt-4 ${color}`}>
        {value}
      </div>
      <div className="flex justify-between items-end mt-4 gap-2">
        {sub && <div className="font-mono text-[11px] text-txt-3 tracking-[.04em]">{sub}</div>}
        <Sparkline
          data={spark}
          color={color === "text-warn" ? "var(--color-warn)" : color === "text-good" ? "var(--color-good)" : "var(--color-primary-300)"}
        />
      </div>
    </div>
  );
}

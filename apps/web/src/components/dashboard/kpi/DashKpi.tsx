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
      className="bg-ink-200 border border-border border-l-[3px] border-l-primary-300 p-[16px_18px] min-h-35.5 flex flex-col gap-1 animate-count-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="kicker text-txt-3">{label}</div>
      <div
        className={`font-(--font-display) text-[32px] tracking-normal leading-none mt-1 ${
          color === "text-warn" 
            ? "text-warn" 
            : color === "text-good" 
              ? "text-good" 
              : "text-txt-1"
        }`}
      >
        {value}
      </div>
      {sub && (
        <div className="font-(--font-mono) text-[10px] text-txt-3 mt-1">{sub}</div>
      )}
      <div className="mt-auto pt-2 text-primary-300 opacity-50">{icon}</div>
    </div>
  );
}
import type { CSSProperties } from "react";
import type { InViewCardProps } from "./types";

const ATTENDANCE_ROWS = [
  { name: "Marko Nikolić", index: "0023/22", status: "prisutan", accent: "var(--color-good)" },
  { name: "Ana Savić", index: "0041/23", status: "prisutan", accent: "var(--color-good)" },
  { name: "Jovan Petrović", index: "0017/22", status: "kasni", accent: "var(--color-warn)" },
  { name: "Milica Đorđević", index: "0058/23", status: "odsutan", accent: "var(--color-warn)" },
  { name: "Stefan Ilić", index: "0031/22", status: "prisutan", accent: "var(--color-good)" },
  { name: "Tijana Vukić", index: "0062/23", status: "prisutan", accent: "var(--color-good)" },
];

const ROW_VARIANTS = {
  kasni: "border-[color:var(--color-warn)] bg-[color-mix(in_srgb,var(--color-warn)_12%,var(--landing-surface))]",
  odsutan: "border-[color:var(--color-warn)] bg-[color-mix(in_srgb,var(--color-warn)_10%,var(--landing-surface))]",
  prisutan: "border-[color:var(--landing-border)] bg-[color:var(--landing-surface)]",
};

export function AttendanceCard({ inView }: InViewCardProps) {
  return (
    <div className="flex h-full flex-col font-mono text-[11px]">
      <div className="mb-3 text-[10px] font-bold tracking-widest text-[color:var(--landing-subtle)]">EVIDENCIJA PRISUSTVA</div>
      <div className="flex flex-1 flex-col gap-1 overflow-hidden">
        {ATTENDANCE_ROWS.map((row, index) => (
          <div
            key={`${row.index}-${row.status}`}
            className={`flex items-center justify-between border px-2 py-1.5 transition-all duration-500 ${ROW_VARIANTS[row.status as keyof typeof ROW_VARIANTS]}`}
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateX(0)" : "translateX(-12px)",
              transitionDelay: `${index * 70}ms`,
              "--row-accent": row.accent,
            } as CSSProperties}
          >
            <span className="text-[color:var(--landing-muted)]">{row.name}</span>
            <span className="text-[color:var(--landing-subtle)]">{row.index}</span>
            <span className="text-[10px] font-bold text-[color:var(--row-accent)]">
              {row.status}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 animate-pulse bg-[color:var(--color-good)]" />
        <span className="text-[color:var(--landing-subtle)]">4 prisutna · 1 kasni · 1 odsutan</span>
      </div>
    </div>
  );
}

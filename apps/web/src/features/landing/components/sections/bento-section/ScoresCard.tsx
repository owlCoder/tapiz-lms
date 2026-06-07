import type { CSSProperties } from "react";
import type { InViewCardProps } from "./types";

const SCORE_ROWS = [
  { subject: "Matematika 2", points: "68/100", status: "položen", accent: "var(--color-good)" },
  { subject: "Fizika", points: "41/80", status: "u toku", accent: "var(--color-warn)" },
  { subject: "Programiranje", points: "91/100", status: "položen", accent: "var(--color-good)" },
  { subject: "Baze podataka", points: "12/100", status: "nije pao", accent: "var(--color-warn)" },
  { subject: "Mreže", points: "55/80", status: "položen", accent: "var(--color-good)" },
];

export function ScoresCard({ inView }: InViewCardProps) {
  return (
    <div className="flex h-full flex-col font-mono text-[11px]">
      <div className="mb-3 text-[10px] font-bold tracking-widest text-[color:var(--landing-subtle)]">BODOVNE TABELE</div>
      <div className="flex flex-col gap-0 overflow-hidden border border-[color:var(--landing-border)]">
        <div className="grid grid-cols-[2fr_1fr_1.1fr] border-b border-[color:var(--landing-border)] bg-[color:var(--landing-surface-strong)] px-2 py-1.5 text-[color:var(--landing-subtle)]">
          <span>predmet</span>
          <span>bodovi</span>
          <span>status</span>
        </div>
        {SCORE_ROWS.map((row, index) => (
          <div
            key={`${row.subject}-${row.points}`}
            className="grid grid-cols-[2fr_1fr_1.1fr] border-b border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] px-2 py-1.5 transition-all duration-500 last:border-b-0"
            style={{ opacity: inView ? 1 : 0, transitionDelay: `${index * 60}ms`, "--row-accent": row.accent } as CSSProperties}
          >
            <span className="truncate pr-1 text-[color:var(--landing-muted)]">{row.subject}</span>
            <span className="text-[color:var(--landing-text)]">{row.points}</span>
            <span className="font-bold text-[color:var(--row-accent)]">
              {row.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

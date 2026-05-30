import type { InViewCardProps } from "./types";

const SCORE_ROWS = [
  { subject: "Matematika 2", points: "68/100", status: "položen", accent: "#1D9E75" },
  { subject: "Fizika", points: "41/80", status: "u toku", accent: "#BA7517" },
  { subject: "Programiranje", points: "91/100", status: "položen", accent: "#1D9E75" },
  { subject: "Baze podataka", points: "12/100", status: "nije pao", accent: "#D4537E" },
  { subject: "Mreže", points: "55/80", status: "položen", accent: "#1D9E75" },
];

export function ScoresCard({ inView }: InViewCardProps) {
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-3 text-txt-4">BODOVNE TABELE</div>
      <div className="flex flex-col gap-0 overflow-hidden border border-border">
        <div className="grid grid-cols-[2fr_1fr_1.1fr] px-2 py-1.5 bg-ink-400 border-b border-border text-txt-4">
          <span>predmet</span>
          <span>bodovi</span>
          <span>status</span>
        </div>
        {SCORE_ROWS.map((row, index) => (
          <div
            key={`${row.subject}-${row.points}`}
            className="grid grid-cols-[2fr_1fr_1.1fr] px-2 py-1.5 transition-all duration-500 bg-ink-300 border-b border-border last:border-b-0"
            style={{ opacity: inView ? 1 : 0, transitionDelay: `${index * 60}ms` }}
          >
            <span className="truncate pr-1 text-txt-2">{row.subject}</span>
            <span className="text-txt-1">{row.points}</span>
            <span className="font-bold" style={{ color: row.accent }}>
              {row.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

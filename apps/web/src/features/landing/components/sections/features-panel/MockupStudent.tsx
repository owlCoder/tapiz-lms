import type { CSSProperties } from "react";
import { MockupShell } from "./MockupShell";

const progressRows = [
  { name: "Matematika 2", prisutno: 11, ukupno: 13, bodovi: 68, max: 100, accent: "var(--color-primary-400)" },
  { name: "Fizika", prisutno: 9, ukupno: 12, bodovi: 52, max: 80, accent: "var(--color-good)" },
  { name: "Programiranje", prisutno: 13, ukupno: 13, bodovi: 91, max: 100, accent: "var(--color-primary-700)" },
];

export function MockupStudent() {
  return (
    <MockupShell title="tapiz · moji predmeti">
      <div className="flex flex-1 flex-col gap-3 overflow-hidden p-5">
        <div className="text-[11px] font-bold text-[color:var(--landing-text)]">Tvoj napredak · Semestar 2</div>
        {progressRows.map((subject) => (
          <div key={subject.name} className="border border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] p-3" style={{ "--row-accent": subject.accent } as CSSProperties}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[color:var(--landing-text)]">{subject.name}</span>
              <span className="text-[10px] text-[color:var(--row-accent)]">
                {subject.bodovi}/{subject.max} bod.
              </span>
            </div>
            <div className="mb-1 h-1 bg-[color:var(--landing-surface-strong)]">
              <div className="h-full bg-[color:var(--row-accent)] transition-all" style={{ width: `${(subject.prisutno / subject.ukupno) * 100}%` }} />
            </div>
            <div className="text-[10px] text-[color:var(--landing-subtle)]">{subject.prisutno}/{subject.ukupno} prisustvo</div>
          </div>
        ))}
      </div>
    </MockupShell>
  );
}

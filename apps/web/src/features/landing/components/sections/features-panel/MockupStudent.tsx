import { MockupShell } from "./MockupShell";

const progressRows = [
  { name: "Matematika 2", prisutno: 11, ukupno: 13, bodovi: 68, max: 100, accent: "#378ADD" },
  { name: "Fizika", prisutno: 9, ukupno: 12, bodovi: 52, max: 80, accent: "#1D9E75" },
  { name: "Programiranje", prisutno: 13, ukupno: 13, bodovi: 91, max: 100, accent: "#534AB7" },
];

export function MockupStudent() {
  return (
    <MockupShell title="tapiz · moji predmeti">
      <div className="flex flex-1 flex-col gap-3 overflow-hidden p-5">
        <div className="text-[11px] font-bold text-txt-1">Tvoj napredak · Semestar 2</div>
        {progressRows.map((subject) => (
          <div key={subject.name} className="border border-border bg-ink-300 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-txt-1">{subject.name}</span>
              <span className="text-[10px]" style={{ color: subject.accent }}>
                {subject.bodovi}/{subject.max} bod.
              </span>
            </div>
            <div className="mb-1 h-1 bg-ink-400">
              <div
                className="h-full transition-all"
                style={{ width: `${(subject.prisutno / subject.ukupno) * 100}%`, background: subject.accent }}
              />
            </div>
            <div className="text-[10px] text-txt-4">{subject.prisutno}/{subject.ukupno} prisustvo</div>
          </div>
        ))}
      </div>
    </MockupShell>
  );
}

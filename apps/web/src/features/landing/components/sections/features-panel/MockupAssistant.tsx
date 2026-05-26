import { MockupShell } from "./MockupShell";

const attendanceRows = [
  { name: "Marko Nikolić", t: "10:03", ok: true },
  { name: "Ana Savić", t: "10:04", ok: true },
  { name: "Jovan Petrović", t: "10:06", ok: true },
  { name: "Milica Đ.", t: "—", ok: false },
];

export function MockupAssistant() {
  return (
    <MockupShell title="tapiz · QR sesija">
      <div className="flex flex-1 flex-col gap-4 overflow-hidden p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-txt-1">Matematika 2 · Vežbe</div>
            <div className="mt-0.5 text-[10px] text-txt-4">Sreda 10:00 · Sala B12</div>
          </div>
          <div className="flex items-center gap-1.5 border border-good/30 bg-good/10 px-2.5 py-1">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-good" />
            <span className="text-[10px] font-bold text-good">AKTIVAN</span>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-border bg-ink-300">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="5" y="5" width="3" height="3" fill="currentColor" />
              <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="16" y="5" width="3" height="3" fill="currentColor" />
              <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="5" y="16" width="3" height="3" fill="currentColor" />
              <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M16 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <div className="text-[10px] text-txt-4">PRISUSTVO · REALNO VREME</div>
            {attendanceRows.map((student) => (
              <div key={student.name} className="flex items-center justify-between border border-border bg-ink-300 px-2 py-1.5">
                <span className="text-[11px] text-txt-2">{student.name}</span>
                <span className={`text-[10px] ${student.ok ? "text-good" : "text-txt-4"}`}>
                  {student.ok ? `✓ ${student.t}` : "čeka"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] text-txt-4">
            <span>Osvežavanje koda</span>
            <span className="text-[#378ADD]">18s</span>
          </div>
          <div className="h-1 bg-ink-400">
            <div className="h-full w-3/5 bg-[#378ADD]" />
          </div>
        </div>
      </div>
    </MockupShell>
  );
}

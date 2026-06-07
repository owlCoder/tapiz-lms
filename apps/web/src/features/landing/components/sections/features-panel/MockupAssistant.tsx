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
            <div className="text-[11px] font-bold text-[color:var(--landing-text)]">Matematika 2 · Vežbe</div>
            <div className="mt-0.5 text-[10px] text-[color:var(--landing-subtle)]">Sreda 10:00 · Sala B12</div>
          </div>
          <div className="flex items-center gap-1.5 border border-[color:var(--color-good)] bg-[color-mix(in_srgb,var(--color-good)_10%,var(--landing-surface))] px-2.5 py-1">
            <span className="h-1.5 w-1.5 animate-pulse bg-[color:var(--color-good)]" />
            <span className="text-[10px] font-bold text-[color:var(--color-good)]">AKTIVAN</span>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-[color:var(--landing-border)] bg-[color:var(--landing-surface)]">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="text-[color:var(--landing-text)]">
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
            <div className="text-[10px] text-[color:var(--landing-subtle)]">PRISUSTVO · REALNO VREME</div>
            {attendanceRows.map((student) => (
              <div key={student.name} className="flex items-center justify-between border border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] px-2 py-1.5">
                <span className="text-[11px] text-[color:var(--landing-muted)]">{student.name}</span>
                <span className={student.ok ? "text-[10px] text-[color:var(--color-good)]" : "text-[10px] text-[color:var(--landing-subtle)]"}>
                  {student.ok ? `✓ ${student.t}` : "čeka"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] text-[color:var(--landing-subtle)]">
            <span>Osvežavanje koda</span>
            <span className="text-[color:var(--landing-accent)]">18s</span>
          </div>
          <div className="h-1 bg-[color:var(--landing-surface-strong)]">
            <div className="h-full w-3/5 bg-[color:var(--landing-accent)]" />
          </div>
        </div>
      </div>
    </MockupShell>
  );
}

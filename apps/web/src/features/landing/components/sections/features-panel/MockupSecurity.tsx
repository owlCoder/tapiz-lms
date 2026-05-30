import { MockupShell } from "./MockupShell";

const activeSessions = [
  { device: "Chrome · Windows", loc: "Novi Sad, RS", current: true },
  { device: "Mobile · Android", loc: "Novi Sad, RS", current: false },
];

const auditRows = [
  { action: "Prijava", time: "danas 10:02" },
  { action: "Promena lozinke", time: "pre 3 dana" },
  { action: "2FA aktiviran", time: "pre 7 dana" },
];

export function MockupSecurity() {
  return (
    <MockupShell title="tapiz · bezbednost naloga">
      <div className="flex flex-1 flex-col gap-4 overflow-hidden p-5">
        <div className="flex items-center justify-between border border-[#534AB7]/25 bg-[#534AB7]/10 p-3">
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth="2" strokeLinecap="round">
              <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <span className="text-[11px] font-semibold text-txt-1">Dvofaktorska zaštita</span>
          </div>
          <span className="text-[10px] font-bold text-good">AKTIVNA</span>
        </div>

        <div>
          <div className="mb-2 text-[10px] font-bold text-txt-4">AKTIVNE SESIJE</div>
          {activeSessions.map((session) => (
            <div key={session.device} className="mb-1 flex items-center justify-between border border-border bg-ink-300 px-3 py-2">
              <div>
                <div className="text-[11px] text-txt-1">{session.device}</div>
                <div className="text-[10px] text-txt-4">{session.loc}</div>
              </div>
              {session.current ? (
                <span className="text-[10px] font-bold text-good">TRENUTNA</span>
              ) : (
                <button className="bg-transparent text-[10px] text-warn">Odjavi</button>
              )}
            </div>
          ))}
        </div>

        <div>
          <div className="mb-2 text-[10px] font-bold text-txt-4">AUDIT LOG</div>
          {auditRows.map((log, index) => (
            <div key={log.action} className={`flex items-center justify-between py-1.5 text-[10px] ${index < auditRows.length - 1 ? "border-b border-border" : ""}`}>
              <span className="text-txt-2">{log.action}</span>
              <span className="text-txt-4">{log.time}</span>
            </div>
          ))}
        </div>
      </div>
    </MockupShell>
  );
}

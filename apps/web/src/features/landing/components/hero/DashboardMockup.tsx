// components/landing/DashboardMockup.tsx
import { LogoMark } from "../../../../shared/components/icons";

export function DashboardMockup() {
  const bars = [38, 55, 47, 68, 72, 65, 80];
  const days = ["P", "U", "S", "C", "P", "S", "N"];

  return (
    <div className="w-full rounded-2xl bg-[var(--color-ink-200)] border border-[var(--color-border)] overflow-hidden shadow-lg ring-1 ring-[var(--color-border)]">
      {/* Titlebar */}
      <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-ink-100)]">
        {["#FF5F57", "#FFBD2E", "#28C840"].map((c, i) => (
          <span key={i} className="w-2.5 h-2.5 rounded-full opacity-70" style={{ background: c }} />
        ))}
        <span className="flex-1 text-center text-[10px] text-[var(--color-txt-3)] tracking-wide">Tapiz Labs</span>
      </div>

      {/* Top nav strip */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-ink-100)]">
        <div className="flex items-center gap-1.5">
          <LogoMark size={20} />
          <span className="text-[11px] font-bold text-[var(--color-txt-1)]">Tapiz</span>
        </div>
        <div className="flex gap-3">
          {["Studenti", "Predmeti", "Analitika"].map((l, i) => (
            <span
              key={i}
              className={`text-[9px] ${
                i === 0 
                  ? "text-[var(--color-primary-300)] font-semibold" 
                  : "text-[var(--color-txt-3)]"
              }`}
            >
              {l}
            </span>
          ))}
        </div>
        <div className="w-5.5 h-5.5 rounded-full bg-[var(--color-primary-300)]/20 flex items-center justify-center">
          <span className="text-[8px] text-[var(--color-primary-300)] font-bold">JD</span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col gap-3 bg-[var(--color-ink-200)]">
        {/* Stat row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Prisustvo", value: "92%", color: "var(--color-good)" },
            { label: "Studenti", value: "234", color: "var(--color-primary-300)" },
            { label: "Poeni", value: "1,284", color: "var(--color-signal-400)" },
          ].map((s, i) => (
            <div 
              key={i} 
              className="p-2 rounded-lg bg-[var(--color-ink-100)] border border-[var(--color-border)] hover:border-[var(--color-primary-300)] transition-colors duration-200"
            >
              <div className="text-[7px] text-[var(--color-txt-3)] uppercase tracking-wider mb-0.5">{s.label}</div>
              <div className="text-base font-extrabold tracking-tight" style={{ color: s.color }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Two column: chart + QR */}
        <div className="grid grid-cols-[1fr_0.8fr] gap-2">
          <div className="p-2.5 rounded-lg bg-[var(--color-ink-100)] border border-[var(--color-border)]">
            <div className="text-[7px] text-[var(--color-txt-3)] uppercase tracking-wider mb-2">Prisustvo — ova nedelja</div>
            <div className="flex items-end gap-1.5" style={{ height: "50px" }}>
              {bars.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                  <div
                    className="w-full rounded-sm transition-all duration-300"
                    style={{
                      height: `${h * 0.5}px`,
                      background: i === 6
                        ? `linear-gradient(to top, var(--color-primary-900), var(--color-primary-300))`
                        : `var(--color-primary-300)`,
                      opacity: i === 6 ? 1 : 0.3,
                    }}
                  />
                  <span className="text-[6px] text-[var(--color-txt-4)]">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-[var(--color-primary-300)]/5 border border-[var(--color-primary-300)]/20 flex flex-col items-center justify-center gap-1.5">
            <div className="text-[7px] text-[var(--color-txt-3)] uppercase tracking-wider">QR sesija</div>
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
              <rect x="3" y="3" width="14" height="14" rx="2.5" stroke="var(--color-primary-300)" strokeWidth="1.5" fill="none" />
              <rect x="6" y="6" width="5" height="5" rx="1" fill="var(--color-primary-300)" />
              <rect x="27" y="3" width="14" height="14" rx="2.5" stroke="var(--color-primary-300)" strokeWidth="1.5" fill="none" />
              <rect x="30" y="6" width="5" height="5" rx="1" fill="var(--color-primary-300)" />
              <rect x="3" y="27" width="14" height="14" rx="2.5" stroke="var(--color-primary-300)" strokeWidth="1.5" fill="none" />
              <rect x="6" y="30" width="5" height="5" rx="1" fill="var(--color-primary-300)" />
              <rect x="21" y="21" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="28" y="21" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="35" y="21" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="21" y="28" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="35" y="28" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="21" y="35" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="28" y="35" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
              <rect x="35" y="35" width="5" height="5" rx="1" fill="var(--color-primary-300)/50" />
            </svg>
            <div className="text-[7px] text-[var(--color-primary-300)] px-2 py-0.5 bg-[var(--color-primary-300)]/10 rounded-full flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[var(--color-good)] inline-block animate-pulse" />
              Aktivan · 28s
            </div>
          </div>
        </div>

        {/* Student list mini */}
        <div className="rounded-lg bg-[var(--color-ink-100)] border border-[var(--color-border)] overflow-hidden">
          <div className="flex justify-between px-2.5 py-1.5 border-b border-[var(--color-border)]">
            <span className="text-[7px] text-[var(--color-txt-3)] uppercase tracking-wider">Poslednje aktivnosti</span>
            <span className="text-[7px] text-[var(--color-primary-300)] cursor-pointer hover:text-[var(--color-primary-400)] transition-colors">Vidi sve ?</span>
          </div>
          {[
            { name: "Ana Popovic", action: "Prisustvo potvrdeno", time: "2m", ok: true },
            { name: "Marko Jovic", action: "Bod dodat · UVIT", time: "5m", ok: true },
            { name: "Nina Stanic", action: "Izostanak evidentiran", time: "12m", ok: false },
          ].map((r, i) => (
            <div key={i} className={`flex items-center gap-2 px-2.5 py-1.5 ${i < 2 ? "border-b border-[var(--color-border)]" : ""}`}>
              <div
                className="w-4.5 h-4.5 rounded-full shrink-0 flex items-center justify-center text-[6px] font-bold"
                style={{
                  background: r.ok 
                    ? "var(--color-good)/15" 
                    : "var(--color-warn)/15",
                  color: r.ok ? "var(--color-good)" : "var(--color-warn)",
                }}
              >
                {r.name.split(" ").map((n) => n[0]).join("")}
              </div>
              <div className="flex-1">
                <div className="text-[8px] font-semibold text-[var(--color-txt-1)]">{r.name}</div>
                <div className="text-[7px] text-[var(--color-txt-3)]">{r.action}</div>
              </div>
              <span className="text-[7px] text-[var(--color-txt-4)]">{r.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
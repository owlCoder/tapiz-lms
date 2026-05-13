// components/landing/DashboardMockup.tsx
import { LogoMark } from "../icons";

export function DashboardMockup() {
  const bars = [38, 55, 47, 68, 72, 65, 80];
  const days = ["P", "U", "S", "Č", "P", "S", "N"];

  return (
    <div className="dashboard-mockup-wrapper w-full rounded-2xl bg-[rgba(9,22,42,0.95)] border border-[rgba(55,138,221,0.25)] overflow-hidden shadow-2xl shadow-black/60 backdrop-blur-sm ring-1 ring-white/5">
      {/* Titlebar */}
      <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b border-white/10 bg-white/3">
        {["#FF5F57", "#FFBD2E", "#28C840"].map((c, i) => (
          <span key={i} className="w-2.5 h-2.5 rounded-full opacity-70" style={{ background: c }} />
        ))}
        <span className="flex-1 text-center text-[10px] text-white/30 tracking-wide">Tapiz Labs</span>
      </div>

      {/* Top nav strip */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-[rgba(55,138,221,0.03)]">
        <div className="flex items-center gap-1.5">
          <LogoMark size={20} />
          <span className="text-[11px] font-bold text-white">Tapiz</span>
        </div>
        <div className="flex gap-3">
          {["Studenti", "Predmeti", "Analitika"].map((l, i) => (
            <span
              key={i}
              className={`text-[9px] ${i === 0 ? "text-[#5ee7ff] font-semibold" : "text-white/40"}`}
            >
              {l}
            </span>
          ))}
        </div>
        <div className="w-5.5 h-5.5 rounded-full bg-[rgba(55,138,221,0.25)] flex items-center justify-center">
          <span className="text-[8px] text-[#5ee7ff] font-bold">JD</span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col gap-3">
        {/* Stat row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Prisustvo", value: "92%", color: "#4dd6a3" },
            { label: "Studenti", value: "234", color: "#5ee7ff" },
            { label: "Poeni", value: "1,284", color: "#d4ff3a" },
          ].map((s, i) => (
            <div key={i} className="p-2 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-colors duration-200">
              <div className="text-[7px] text-white/40 uppercase tracking-wider mb-0.5">{s.label}</div>
              <div className="text-base font-extrabold tracking-tight" style={{ color: s.color }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Two column: chart + QR */}
        <div className="grid grid-cols-[1fr_0.8fr] gap-2">
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[7px] text-white/40 uppercase tracking-wider mb-2">Prisustvo — ova nedelja</div>
            <div className="flex items-end gap-1.5" style={{ height: "50px" }}>
              {bars.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                  <div
                    className="w-full rounded-sm"
                    style={{
                      height: `${h * 0.5}px`,
                      background: i === 6
                        ? "linear-gradient(to top, #062f3b, #5ee7ff)"
                        : "rgba(55,138,221,0.3)",
                    }}
                  />
                  <span className="text-[6px] text-white/30">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-[rgba(55,138,221,0.08)] border border-[rgba(55,138,221,0.2)] flex flex-col items-center justify-center gap-1.5">
            <div className="text-[7px] text-white/40 uppercase tracking-wider">QR sesija</div>
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
              <rect x="3" y="3" width="14" height="14" rx="2.5" stroke="#5ee7ff" strokeWidth="1.5" fill="none" />
              <rect x="6" y="6" width="5" height="5" rx="1" fill="#5ee7ff" />
              <rect x="27" y="3" width="14" height="14" rx="2.5" stroke="#5ee7ff" strokeWidth="1.5" fill="none" />
              <rect x="30" y="6" width="5" height="5" rx="1" fill="#5ee7ff" />
              <rect x="3" y="27" width="14" height="14" rx="2.5" stroke="#5ee7ff" strokeWidth="1.5" fill="none" />
              <rect x="6" y="30" width="5" height="5" rx="1" fill="#5ee7ff" />
              <rect x="21" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="28" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="21" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="21" y="28" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="28" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="21" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="28" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
              <rect x="35" y="35" width="5" height="5" rx="1" fill="rgba(55,138,221,0.5)" />
            </svg>
            <div className="text-[7px] text-[#5ee7ff] px-2 py-0.5 bg-[rgba(55,138,221,0.2)] rounded-full flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#4dd6a3] inline-block animate-pulse" />
              Aktivan · 28s
            </div>
          </div>
        </div>

        {/* Student list mini */}
        <div className="rounded-lg bg-white/5 border border-white/10 overflow-hidden">
          <div className="flex justify-between px-2.5 py-1.5 border-b border-white/10">
            <span className="text-[7px] text-white/40 uppercase tracking-wider">Poslednje aktivnosti</span>
            <span className="text-[7px] text-[#5ee7ff] cursor-pointer hover:text-white transition-colors">Vidi sve →</span>
          </div>
          {[
            { name: "Ana Popović", action: "Prisustvo potvrđeno", time: "2m", ok: true },
            { name: "Marko Jović", action: "Bod dodat · UVIT", time: "5m", ok: true },
            { name: "Nina Stanić", action: "Izostanak evidentiran", time: "12m", ok: false },
          ].map((r, i) => (
            <div key={i} className={`flex items-center gap-2 px-2.5 py-1.5 ${i < 2 ? "border-b border-white/10" : ""}`}>
              <div
                className="w-4.5 h-4.5 rounded-full shrink-0 flex items-center justify-center text-[6px] font-bold"
                style={{
                  background: r.ok ? "rgba(29,158,117,0.2)" : "rgba(226,75,74,0.15)",
                  color: r.ok ? "#4dd6a3" : "#E24B4A",
                }}
              >
                {r.name.split(" ").map((n) => n[0]).join("")}
              </div>
              <div className="flex-1">
                <div className="text-[8px] font-semibold text-white/80">{r.name}</div>
                <div className="text-[7px] text-white/40">{r.action}</div>
              </div>
              <span className="text-[7px] text-white/30">{r.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

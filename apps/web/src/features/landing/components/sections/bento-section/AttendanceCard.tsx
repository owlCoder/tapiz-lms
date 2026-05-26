import type { InViewCardProps } from "./types";

const ATTENDANCE_ROWS = [
  { name: "Marko Nikolić", index: "0023/22", status: "prisutan", accent: "#1D9E75" },
  { name: "Ana Savić", index: "0041/23", status: "prisutan", accent: "#1D9E75" },
  { name: "Jovan Petrović", index: "0017/22", status: "kasni", accent: "#BA7517" },
  { name: "Milica Đorđević", index: "0058/23", status: "odsutan", accent: "#D4537E" },
  { name: "Stefan Ilić", index: "0031/22", status: "prisutan", accent: "#1D9E75" },
  { name: "Tijana Vukić", index: "0062/23", status: "prisutan", accent: "#1D9E75" },
];

const ROW_VARIANTS = {
  kasni: "border-[#ba751740] bg-[#ba75171a]",
  odsutan: "border-[#d4537e33] bg-[#d4537e14]",
  prisutan: "border-border bg-ink-300",
};

export function AttendanceCard({ inView }: InViewCardProps) {
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-3 text-txt-4">EVIDENCIJA PRISUSTVA</div>
      <div className="flex-1 flex flex-col gap-1 overflow-hidden">
        {ATTENDANCE_ROWS.map((row, index) => (
          <div
            key={`${row.index}-${row.status}`}
            className={`flex items-center justify-between px-2 py-1.5 transition-all duration-500 ${
              ROW_VARIANTS[row.status as keyof typeof ROW_VARIANTS]
            }`}
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateX(0)" : "translateX(-12px)",
              transitionDelay: `${index * 70}ms`,
            }}
          >
            <span className="text-txt-2">{row.name}</span>
            <span className="text-txt-4">{row.index}</span>
            <span className="font-bold text-[10px]" style={{ color: row.accent }}>
              {row.status}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
        <span className="text-txt-4">4 prisutna · 1 kasni · 1 odsutan</span>
      </div>
    </div>
  );
}

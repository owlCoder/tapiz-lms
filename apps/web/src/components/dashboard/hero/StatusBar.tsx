import { Gear } from "../../icons";

interface StatusBarProps {
  onAdminOpen: () => void;
}

export function StatusBar({ onAdminOpen }: StatusBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-0 border-b border-border bg-ink-100 text-[11px] font-mono">
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border">
        <span className="w-1.5 h-1.5 bg-good tz-pulse shrink-0" />
        <span className="text-good tracking-[.06em] font-medium">Svi sistemi rade ispravno</span>
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap">
        {[
          { label: "UPTIME", value: "—" },
          { label: "API", value: "v6.0.1 · 30ms" },
          { label: "BAZA", value: "pg 17.9" },
          { label: "INFRASTRUKTURA", value: "● Operativno", cls: "text-good" },
        ].map(({ label, value, cls = "text-txt-1" }) => (
          <div key={label} className="flex flex-col px-4 py-2.5 border-l border-border">
            <span className="text-[9px] tracking-[.2em] text-txt-4 uppercase mb-0.5">{label}</span>
            <span className={`font-semibold tracking-[.04em] ${cls}`}>{value}</span>
          </div>
        ))}
      </div>
      <button
        onClick={onAdminOpen}
        className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors tracking-[.08em] uppercase text-[10px] font-medium shrink-0"
      >
        <Gear size={11} />
        <span>Admin</span>
      </button>
    </div>
  );
}

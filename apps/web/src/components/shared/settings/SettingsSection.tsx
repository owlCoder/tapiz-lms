import { hoverBtn, leaveBtn } from "../../../helpers/settingsDialogHelper";
import { ChevronRight, Info } from "../../icons";

// ─── Section Components ───────────────────────────────────────────────────────
export function SLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10.5px] font-semibold uppercase tracking-widest px-1 mb-1.5 mt-5 first:mt-0" 
       style={{ color: "var(--s-muted)" }}>
      {children}
    </p>
  );
}

export function SDivider() {
  return <div className="my-2" style={{ height: 1, background: "var(--s-border)" }} />;
}

export function SRow({ icon, label, desc, onClick, danger = false, right, disabled = false }: {
  icon: React.ReactNode; label: string; desc: string;
  onClick?: () => void; danger?: boolean; right?: React.ReactNode; disabled?: boolean;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick} disabled={disabled}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
      style={{ color: danger ? "var(--s-danger)" : "var(--s-text)", transition: "background 0.1s" }}
      onMouseEnter={e => { if (!disabled) hoverBtn(e.currentTarget, danger ? "var(--s-danger-hover)" : "var(--s-hover)"); }}
      onMouseLeave={e => { leaveBtn(e.currentTarget); }}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: danger ? "var(--s-danger-icon-bg)" : "var(--s-icon-bg)", color: danger ? "var(--s-danger)" : "var(--s-accent)" }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium" style={{ color: danger ? "var(--s-danger)" : "var(--s-text)" }}>{label}</div>
        <div className="text-xs mt-0.5 leading-snug" style={{ color: "var(--s-muted)" }}>{desc}</div>
      </div>
      {right ?? <span style={{ color: "var(--s-muted)", opacity: 0.5 }}>{<ChevronRight size={13} />}</span>}
    </button>
  );
}

export function SInput({ label, type = "text", value, onChange, placeholder, disabled, onFocusStyle }: {
  label: string; type?: string; value: string;
  onChange: (v: string) => void; placeholder?: string; disabled?: boolean;
  onFocusStyle?: { border: string; shadow: string };
}) {
  const dfBorder = "var(--s-border)";
  const focBorder = onFocusStyle?.border ?? "var(--s-accent)";
  const focShadow = onFocusStyle?.shadow ?? "0 0 0 3px rgba(59,130,246,0.18)";
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: "var(--s-text-soft)" }}>{label}</label>
      <input
        type={type} value={value} disabled={disabled} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        className="block w-full px-3 py-2 rounded-lg text-sm"
        style={{ background: "var(--s-input)", border: `1px solid ${dfBorder}`, color: "var(--s-text)", outline: "none", transition: "border-color .15s, box-shadow .15s" }}
        onFocus={e => { e.currentTarget.style.borderColor = focBorder; e.currentTarget.style.boxShadow = focShadow; }}
        onBlur={e => { e.currentTarget.style.borderColor = dfBorder; e.currentTarget.style.boxShadow = "none"; }}
      />
    </div>
  );
}

export function ErrBanner({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
      style={{ background: "var(--s-danger-panel)", color: "var(--s-danger)", border: "1px solid var(--s-danger-border)" }}>
      {<Info size={12} />} {msg}
    </div>
  );
}

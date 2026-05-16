import { ChevronRight, Info } from "../../../shared/components/icons";

export function SRow({
  icon,
  label,
  desc,
  onClick,
  danger = false,
  right,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  desc: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 8px",
        textAlign: "left",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.4 : 1,
        background: "transparent",
        border: "none",
        borderBottom: "1px solid var(--color-border)",
        transition: "background 0.12s ease",
      }}
      onMouseEnter={e => { if (!disabled) (e.currentTarget as HTMLElement).style.background = "var(--color-ink-400)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
    >
      <div style={{
        width: 34,
        height: 34,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        background: danger ? "rgba(255,122,77,0.08)" : "var(--color-ink-400)",
        border: `1px solid ${danger ? "rgba(255,122,77,0.3)" : "var(--color-border-hi)"}`,
        color: danger ? "var(--color-warn)" : "var(--color-primary-300)",
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 13,
          fontWeight: 600,
          color: danger ? "var(--color-warn)" : "var(--color-txt-1)",
          marginBottom: 2,
        }}>
          {label}
        </div>
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          lineHeight: 1.5,
          color: "var(--color-txt-3)",
        }}>
          {desc}
        </div>
      </div>
      <span style={{ color: "var(--color-txt-4)", flexShrink: 0 }}>
        {right ?? <ChevronRight size={13} />}
      </span>
    </button>
  );
}

export function SInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  disabled,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label style={{
        display: "block",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: "0.15em",
        textTransform: "uppercase",
        color: "var(--color-txt-4)",
        marginBottom: 6,
      }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="input-field"
        style={{ width: "100%" }}
      />
    </div>
  );
}

export function ErrBanner({ msg }: { msg: string }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "10px 12px",
      fontSize: 11,
      fontFamily: "var(--font-mono)",
      background: "rgba(255,122,77,0.08)",
      border: "1px solid rgba(255,122,77,0.3)",
      borderLeft: "3px solid var(--color-warn)",
      color: "var(--color-warn)",
    }}>
      <Info size={12} style={{ flexShrink: 0 }} /> {msg}
    </div>
  );
}

import { Info } from "../../../../shared/components/icons";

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

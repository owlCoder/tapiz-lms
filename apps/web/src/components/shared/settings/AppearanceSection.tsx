import { THEMES } from "../../../constants/SettingsDialog";
import { useTheme } from "../../../hooks/useTheme";
import { SLabel, SDivider } from "./SettingsSection";
import * as Icon from "../../icons";

export function AppearanceSection() {
  const { theme, setTheme } = useTheme();
    return (
      <div>
        <SLabel>Tema aplikacije</SLabel>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map(t => {
            const active = theme === t.id;
            return (
              <button key={t.id} onClick={() => setTheme(t.id)}
                className="relative rounded-xl p-3 text-left active:scale-[0.98]"
                style={{ border: `2px solid ${active ? "var(--s-accent)" : "var(--s-border)"}`, background: active ? "var(--s-active-tile)" : "var(--s-tile)", transition: "border-color .15s, background .15s" }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = "var(--s-text-soft)"; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = "var(--s-border)"; }}>
                <div className="mb-2.5">{t.preview}</div>
                <div className="flex items-center justify-between gap-1">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: active ? "var(--s-accent)" : "var(--s-text)" }}>{t.label}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: "var(--s-muted)" }}>{t.desc}</div>
                  </div>
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: "var(--s-accent)", opacity: active ? 1 : 0, transform: active ? "scale(1)" : "scale(0.5)", transition: "opacity .15s, transform .15s" }}>
                    {<Icon.Check size={10} className="text-white" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <SDivider />
        <SLabel>Aktivna tema</SLabel>
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
          style={{ background: "var(--s-surface)", border: "1px solid var(--s-border)" }}>
          <span style={{ color: "var(--s-accent)" }}>{theme === "light" ? <Icon.Sun /> : <Icon.Moon />}</span>
          <span className="text-sm font-medium" style={{ color: "var(--s-text)" }}>{theme === "light" ? "Svetla tema je aktivna" : "Tamna tema je aktivna"}</span>
        </div>
      </div>
    );
}
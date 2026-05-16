import { Section } from "../../../types/SettingsDialog";
import { X, Gear } from "../../../shared/components/icons";

interface MobileNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

export function MobileNav({ section, setSection, onClose, nav }: MobileNavProps) {
  return (
    <div
      className="flex sm:hidden items-center px-1 pt-3 pb-2 overflow-x-auto"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      <button
        onClick={onClose}
        style={{
          width: 32,
          height: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          marginRight: 4,
          color: "var(--color-txt-3)",
          background: "transparent",
          border: "none",
          cursor: "pointer",
        }}
      >
        <X size={16} />
      </button>
      {nav.map((item) => {
        const active = section === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              fontSize: 11,
              fontWeight: 600,
              whiteSpace: "nowrap",
              flexShrink: 0,
              background: active ? "var(--color-ink-300)" : "transparent",
              borderLeft: active ? "2px solid var(--color-primary-300)" : "2px solid transparent",
              color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
              border: "none",
              cursor: "pointer",
              transition: "background 0.12s ease, color 0.12s ease",
            }}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

interface DesktopNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

export function DesktopNav({ section, setSection, nav }: DesktopNavProps) {
  return (
    <div
      className="hidden sm:flex flex-col flex-1 py-4 px-2.5"
      style={{ background: "var(--color-ink-200)" }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 4px 12px",
          marginBottom: 4,
          borderBottom: "1px solid var(--color-border)",
          color: "var(--color-txt-4)",
        }}
      >
        <Gear size={14} />
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: 9,
          fontWeight: 600,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}>
          Podešavanja
        </span>
      </div>
      <nav className="flex-1 pt-2" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {nav.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                fontSize: 13,
                fontWeight: active ? 600 : 500,
                textAlign: "left",
                cursor: "pointer",
                border: "none",
                borderLeft: active ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                paddingLeft: active ? "calc(10px - 2px)" : 10,
                background: active ? "var(--color-ink-300)" : "transparent",
                color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
                transition: "background 0.12s ease, color 0.12s ease",
              }}
              onMouseEnter={e => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)";
                  (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)";
                }
              }}
              onMouseLeave={e => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)";
                }
              }}
            >
              <span style={{ color: active ? "var(--color-primary-300)" : "var(--color-txt-4)" }}>
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

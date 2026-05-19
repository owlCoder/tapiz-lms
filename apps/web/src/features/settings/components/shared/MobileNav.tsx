import { Section } from "../../../../types/SettingsDialog";
import { X } from "../../../../shared/components/icons";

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

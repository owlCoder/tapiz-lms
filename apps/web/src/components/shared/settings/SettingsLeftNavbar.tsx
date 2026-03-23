import { hoverBtn, leaveBtn } from "../../../helpers/settingsDialogHelper";
import { Section } from "../../../types/SettingsDialog";
import * as Icon from "../../icons";

interface MobileNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

export function MobileNav({ section, setSection, onClose, nav }: MobileNavProps) {
  return (
    <div className="flex sm:hidden items-center gap-1 px-3 pt-3 pb-2 overflow-x-auto" style={{ borderBottom: "1px solid var(--s-border)" }}>
      <button onClick={onClose}
        className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mr-1"
        style={{ color: "var(--s-muted)" }}>
        <Icon.X size={16} />
      </button>
      {nav.map(item => {
        const active = section === item.id;
        return (
          <button key={item.id} onClick={() => setSection(item.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all"
            style={{ background: active ? "var(--s-nav-active)" : "transparent", color: active ? "var(--s-nav-active-text)" : "var(--s-nav-text)" }}>
            <span style={{ color: active ? "var(--s-accent)" : "var(--s-muted)" }}>{item.icon}</span>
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

export function DesktopNav({ section, setSection, onClose, nav }: DesktopNavProps) {
  return (
      <div className="hidden sm:flex flex-col flex-1 py-4 px-2.5">
        <div className="flex items-center gap-2 px-2.5 pb-3 mb-1" style={{ borderBottom: "1px solid var(--s-border)" }}>
          <span style={{ color: "var(--s-muted)" }}><Icon.Gear /></span>
          <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--s-muted)" }}>Podešavanja</span>
        </div>
        <nav className="flex-1 space-y-0.5 pt-2">
          {nav.map(item => {
            const active = section === item.id;
            return (
              <button key={item.id} onClick={() => setSection(item.id)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-left"
                style={{ background: active ? "var(--s-nav-active)" : "transparent", color: active ? "var(--s-nav-active-text)" : "var(--s-nav-text)", transition: "background .1s, color .1s" }}
                onMouseEnter={e => { if (!active) hoverBtn(e.currentTarget, "var(--s-nav-hover)"); }}
                onMouseLeave={e => { if (!active) leaveBtn(e.currentTarget); }}>
                <span style={{ color: active ? "var(--s-accent)" : "var(--s-muted)", transition: "color .1s" }}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="pt-2 mt-2" style={{ borderTop: "1px solid var(--s-border)" }}>
          <button onClick={onClose}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm"
            style={{ color: "var(--s-muted)", transition: "background .1s, color .1s" }}
            onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-nav-hover)", "var(--s-text)")}
            onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-muted)")}>
            <Icon.X /> Zatvori
          </button>
        </div>
      </div>
    );
}
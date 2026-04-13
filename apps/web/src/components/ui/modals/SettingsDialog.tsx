import { useState } from "react";
import { createPortal } from "react-dom";
import { Section } from "../../../types/SettingsDialog";
import { NAV_ITEMS, TITLES } from "../../../constants/SettingsDialog";
import { hoverBtn, leaveBtn } from "../../../helpers/settingsDialogHelper";
import { useTheme } from "../../../hooks/useTheme";
import { X } from "../../icons";
import { AboutSection } from "../../shared/settings/AboutSection";
import { AccountSection } from "../../shared/settings/AccountSection";
import { AppearanceSection } from "../../shared/settings/AppearanceSection";
import { MobileNav, DesktopNav } from "../../shared/settings/SettingsLeftNavbar";


interface SettingsDialogProps { 
  onClose: () => void; 
}

// ─── Main Settings Dialog ────────────────────────────────────────────────────
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const { theme } = useTheme();
  const [section, setSection] = useState<Section>("appearance");
  const dark = theme === "dark";

  const vars = {
    "--s-sidebar": dark ? "#1f2937" : "#f3f4f6",
    "--s-content": dark ? "#111827" : "#ffffff",
    "--s-surface": dark ? "#2d3748" : "#f9fafb",
    "--s-tile": dark ? "#1f2937" : "#ffffff",
    "--s-active-tile": dark ? "#0d1e32" : "#eff6ff",
    "--s-hover": dark ? "#374151" : "#f3f4f6",
    "--s-input": dark ? "#111827" : "#ffffff",
    "--s-border": dark ? "#374151" : "#e5e7eb",
    "--s-text": dark ? "#f9fafb" : "#111827",
    "--s-text-soft": dark ? "#d1d5db" : "#374151",
    "--s-muted": dark ? "#9ca3af" : "#6b7280",
    "--s-accent": dark ? "#3b82f6" : "#175e8d",
    "--s-icon-bg": dark ? "#374151" : "#f3f4f6",
    "--s-danger": dark ? "#f87171" : "#dc2626",
    "--s-danger-muted": dark ? "#fca5a5" : "#ef4444",
    "--s-danger-hover": dark ? "#280f0f" : "#fef2f2",
    "--s-danger-icon-bg": dark ? "rgba(239,68,68,0.12)" : "#fee2e2",
    "--s-danger-panel": dark ? "#1c0a0a" : "#fff5f5",
    "--s-danger-border": dark ? "#4b1c1c" : "#fecaca",
    "--s-nav-active": dark ? "#374151" : "#e5e7eb",
    "--s-nav-active-text": dark ? "#f9fafb" : "#111827",
    "--s-nav-text": dark ? "#9ca3af" : "#6b7280",
    "--s-nav-hover": dark ? "rgba(55,65,81,0.5)" : "rgba(229,231,235,0.5)",
  } as React.CSSProperties;

  return createPortal(
    <div className="fixed inset-0 z-150 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="flex flex-col sm:flex-row w-full sm:max-w-170 rounded-t-2xl sm:rounded-2xl overflow-hidden sm:min-h-130 sm:h-130"
        style={{ ...vars, animation: "var(--animate-scale-in)", maxHeight: "80vh" }}>
        
        {/* Sidebar */}
        <div className="sm:w-50 shrink-0 flex flex-col sm:py-4 sm:px-2.5"
          style={{ background: "var(--s-sidebar)" }}>
          <MobileNav 
            section={section} 
            setSection={setSection} 
            onClose={onClose} 
            nav={NAV_ITEMS} 
          />
          <DesktopNav 
            section={section} 
            setSection={setSection} 
            onClose={onClose} 
            nav={NAV_ITEMS} 
          />
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0" style={{ background: "var(--s-content)" }}>
          <div className="hidden sm:flex items-center justify-between px-6 py-4 shrink-0" 
               style={{ borderBottom: "1px solid var(--s-border)" }}>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 pt-1 rounded-lg flex items-center justify-center shrink-0" 
                   style={{ color: "var(--s-accent)" }}>
                {TITLES[section].icon}
              </div>
              <h2 className="text-base font-semibold" style={{ color: "var(--s-text)" }}>
                {TITLES[section].label}
              </h2>
            </div>
            <button onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ color: "var(--s-muted)" }}
              onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
              onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-muted)")}>
              <X />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 sm:min-h-0">
            {section === "appearance" && <AppearanceSection />}
            {section === "account" && <AccountSection />}
            {section === "about" && <AboutSection />}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
import { useState } from "react";
import { createPortal } from "react-dom";
import { Section } from "../../../types/SettingsDialog";
import { NAV_ITEMS, TITLES } from "../../../config/settingsConstants";
import { X } from "../../icons";
import { AboutSection } from "../../shared/settings/AboutSection";
import { AccountSection } from "../../shared/settings/AccountSection";
import { MobileNav, DesktopNav } from "../../shared/settings/SettingsLeftNavbar";
import { UpdateCheckPage } from "../../shared/settings/UpdateSection";

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [section, setSection] = useState<Section>("account");

  return createPortal(
    <div
      className="fixed inset-0 z-150 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(2px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col sm:flex-row w-full sm:max-w-170 overflow-hidden sm:min-h-130 sm:h-130"
        style={{
          animation: "var(--animate-scale-in)",
          maxHeight: "90vh",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
        }}
      >
        {/* Left sidebar */}
        <div
          className="sm:w-50 shrink-0 flex flex-col"
          style={{
            background: "var(--color-ink-200)",
            borderRight: "1px solid var(--color-border)",
          }}
        >
          <MobileNav section={section} setSection={setSection} onClose={onClose} nav={NAV_ITEMS} />
          <DesktopNav section={section} setSection={setSection} onClose={onClose} nav={NAV_ITEMS} />
        </div>

        {/* Right content */}
        <div
          className="flex-1 flex flex-col min-w-0 min-h-0"
          style={{ background: "var(--color-ink-100)" }}
        >
          <div
            className="hidden sm:flex items-center justify-between px-6 py-4 shrink-0"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
            <div className="flex items-center gap-2.5">
              <div style={{
                width: 28,
                height: 28,
                display: "grid",
                placeItems: "center",
                color: "var(--color-primary-300)",
                background: "var(--color-ink-300)",
                border: "1px solid var(--color-border-hi)",
                flexShrink: 0,
              }}>
                {TITLES[section].icon}
              </div>
              <h2 style={{
                fontFamily: "var(--font-display)",
                fontSize: 14,
                fontWeight: 700,
                color: "var(--color-txt-1)",
              }}>
                {TITLES[section].label}
              </h2>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-txt-3)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--color-txt-1)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-3)")}
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 sm:min-h-0">
            {section === "account" && <AccountSection />}
            {section === "about" && <AboutSection />}
            {section === "update" && <UpdateCheckPage />}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

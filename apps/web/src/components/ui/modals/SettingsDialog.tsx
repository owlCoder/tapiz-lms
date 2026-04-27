// Full-screen settings panel with sidebar navigation for appearance, account, updates, and info.
import { useState } from "react";
import { createPortal } from "react-dom";
import { Section } from "../../../types/SettingsDialog";
import { NAV_ITEMS, TITLES } from "../../../config/settingsConstants";
import { X } from "../../icons";
import { AboutSection } from "../../shared/settings/AboutSection";
import { AccountSection } from "../../shared/settings/AccountSection";
import { AppearanceSection } from "../../shared/settings/AppearanceSection";
import { SessionManagementSection } from "../../shared/settings/SessionManagementSection";
import { MobileNav, DesktopNav } from "../../shared/settings/SettingsLeftNavbar";
import { UpdateCheckPage } from "../../shared/settings/UpdateSection";

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [section, setSection] = useState<Section>("appearance");

  return createPortal(
    <div
      className="fixed inset-0 z-150 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col sm:flex-row w-full sm:max-w-170 rounded-t-2xl sm:rounded-2xl overflow-hidden sm:min-h-130 sm:h-130"
        style={{ animation: "var(--animate-scale-in)", maxHeight: "80vh" }}
      >
        {}
        <div className="sm:w-50 shrink-0 flex flex-col sm:py-4 sm:px-2.5 bg-gray-100">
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

        {}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-gray-50">
          <div className="hidden sm:flex items-center justify-between px-6 py-4 shrink-0 border-b border-gray-200">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 pt-1 rounded-lg flex items-center justify-center shrink-0 text-primary-600">
                {TITLES[section].icon}
              </div>
              <h2 className="text-base font-semibold text-gray-900">
                {TITLES[section].label}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 sm:min-h-0">
            {section === "appearance" && <AppearanceSection />}
            {section === "account" && <AccountSection />}
            {section === "sessions" && <SessionManagementSection />}
            {section === "about" && <AboutSection />}
            {section === "update" && <UpdateCheckPage />}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

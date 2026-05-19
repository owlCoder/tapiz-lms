import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { createPortal } from "react-dom";
import { Section } from "../../../../types/SettingsDialog";
import { NAV_SECTION_IDS, NAV_ICONS } from "../../../../config/settingsConstants";
import { X } from "../../icons";
import { AboutSection } from "../../../../features/settings/components/AboutSection";
import { AccountSection } from "../../../../features/settings/components/AccountSection";
import { MobileNav } from "../../../../features/settings/components/shared/MobileNav";
import { DesktopNav } from "../../../../features/settings/components/shared/DesktopNav";
import { UpdateCheckPage } from "../../../../features/settings/components/UpdateSection";

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const { t } = useNamespace('settings');
  const [section, setSection] = useState<Section>("account");

  const NAV_ITEMS = NAV_SECTION_IDS.map((id) => ({
    id,
    label: t(`settings.nav.${id}`),
    icon: NAV_ICONS[id],
  }));

  const sectionTitle = t(`settings.sections.${section === "about" ? "appInfo" : section}`);

  return createPortal(
    <div
      className="fixed inset-0 z-150 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(2px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex flex-col sm:flex-row w-full sm:max-w-170 overflow-hidden sm:min-h-130 sm:h-130 max-h-[80vh] border border-border-hi border-t-2 border-t-primary-300 animate-scale-in">
        <div className="sm:w-50 shrink-0 flex flex-col bg-ink-200 border-r border-border">
          <MobileNav section={section} setSection={setSection} onClose={onClose} nav={NAV_ITEMS} />
          <DesktopNav section={section} setSection={setSection} nav={NAV_ITEMS} />
        </div>
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-ink-100">
          <div className="hidden sm:flex items-center justify-between px-6 py-4 shrink-0 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 grid place-items-center text-primary-300 bg-ink-300 border border-border-hi shrink-0">
                {NAV_ICONS[section]}
              </div>
              <h2 className="font-display text-sm font-bold text-txt-1">{sectionTitle}</h2>
            </div>
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center text-txt-3 bg-transparent border-none cursor-pointer hover:text-txt-1 transition-colors">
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

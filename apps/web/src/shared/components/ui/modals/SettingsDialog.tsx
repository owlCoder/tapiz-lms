import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { Gear, SidePanel } from "@tapizlabs/ui";
import { Section } from "../../../../types/SettingsDialog";
import { NAV_SECTION_IDS, NAV_ICONS } from "../../../../config/settingsConstants";
import { AboutSection } from "../../../../features/settings";
import { AccountSection } from "../../../../features/settings";
import { UpdateCheckPage } from "../../../../features/settings";

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const { t } = useNamespace('settings');
  const [section, setSection] = useState<Section>("account");

  const navItems = NAV_SECTION_IDS.map((id) => ({
    id,
    label: t(`nav.${id}`),
    icon: NAV_ICONS[id],
  }));

  const sectionTitle = t(`sections.${section === "about" ? "appInfo" : section}`);

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("sidebar.settings")}
      subtitle={sectionTitle}
      icon={<Gear size={18} className="text-primary-300" />}
      closeLabel={t("close")}
    >
      {/* Section nav — horizontal strip (single-column panel) */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-border pb-3">
        {navItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-primary-300/30 bg-ink-300 text-primary-300"
                  : "border-transparent text-txt-3 hover:text-txt-1"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </div>

      {section === "account" && <AccountSection />}
      {section === "about" && <AboutSection />}
      {section === "update" && <UpdateCheckPage />}
    </SidePanel>
  );
}

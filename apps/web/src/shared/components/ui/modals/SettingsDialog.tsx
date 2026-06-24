import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { Gear, SidePanel } from "@tapizlabs/ui";
import { Section } from "../../../../types/SettingsDialog";
import { NAV_SECTION_IDS, NAV_ICONS } from "../../../../config/settingsConstants";
import { SegmentedTabs } from "../segmentedTabs";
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
      {/* Section nav — segmented tabs (single-column panel) */}
      <SegmentedTabs
        className="mb-5"
        activeId={section}
        onChange={setSection}
        items={navItems.map((item) => ({ id: item.id, label: item.label, icon: item.icon }))}
      />

      {section === "account" && <AccountSection />}
      {section === "about" && <AboutSection />}
      {section === "update" && <UpdateCheckPage />}
    </SidePanel>
  );
}

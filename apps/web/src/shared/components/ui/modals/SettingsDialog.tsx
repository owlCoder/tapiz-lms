import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { Gear, SidePanel } from "@tapizlabs/ui";
import { Section } from "../../../../types/SettingsDialog";
import { NAV_SECTION_IDS, NAV_ICONS } from "../../../../config/settingsConstants";
import { SettingsSidebarNav } from "./SettingsSidebarNav";
import { useAuth } from "../../../../features/auth";
import { AboutSection } from "../../../../features/settings";
import { AccountSection } from "../../../../features/settings";
import { AppearanceSection } from "../../../../features/settings";
import { NotificationsSection } from "../../../../features/settings";
import { AccessibilitySection } from "../../../../features/settings";
import { LanguageSection } from "../../../../features/settings";
import { GuideSection } from "../../../../features/settings";

interface SettingsDialogProps {
  onClose: () => void;
  onGuideOpen: () => void;
}

export function SettingsDialog({ onClose, onGuideOpen }: SettingsDialogProps) {
  const { t } = useNamespace('settings');
  const { user } = useAuth();
  const [section, setSection] = useState<Section>("account");

  const visibleSectionIds = user?.role === "student"
    ? NAV_SECTION_IDS.filter((id) => id !== "guide" && id !== "notifications")
    : user?.role !== "assistant"
      ? NAV_SECTION_IDS.filter((id) => id !== "notifications")
      : NAV_SECTION_IDS;

  const navItems = visibleSectionIds.map((id) => ({
    id,
    label: t(`nav.${id}`),
    icon: NAV_ICONS[id],
  }));

  const sectionTitle = t(`sections.${section === "about" ? "appInfo" : section}`);

  const handleStartWizard = () => {
    onClose();
    onGuideOpen();
  };

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("sidebar.settings")}
      subtitle={sectionTitle}
      icon={<Gear size={18} className="text-primary-300" />}
      closeLabel={t("close")}
      width="xl"
    >
      <div className="settings-dialog-content flex min-h-full flex-col gap-4 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-4">
        <SettingsSidebarNav
          items={navItems}
          activeId={section}
          onChange={setSection}
        />

        <div className="min-w-0 rounded-2xl border border-border/55 bg-ink-100/45 p-1 sm:min-h-[calc(100vh-8.5rem)] sm:p-4">
          {section === "account" && <AccountSection />}
          {section === "appearance" && <AppearanceSection />}
          {section === "notifications" && <NotificationsSection />}
          {section === "accessibility" && <AccessibilitySection />}
          {section === "language" && <LanguageSection />}
          {section === "guide" && <GuideSection onStartWizard={handleStartWizard} />}
          {section === "about" && <AboutSection />}
        </div>
      </div>
    </SidePanel>
  );
}

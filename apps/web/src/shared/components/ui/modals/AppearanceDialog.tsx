import { useNamespace } from "../../../../i18n/useNamespace";
import { Palette, SidePanel } from "@tapizlabs/ui";
import { AppearanceSection } from "../../../../features/settings";

interface AppearanceDialogProps {
  onClose: () => void;
}

export function AppearanceDialog({ onClose }: AppearanceDialogProps) {
  const { t } = useNamespace("settings");

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("appearance.title")}
      subtitle={t("appearance.subtitle")}
      icon={<Palette size={18} className="text-primary-300" />}
      closeLabel={t("close")}
    >
      <AppearanceSection />
    </SidePanel>
  );
}

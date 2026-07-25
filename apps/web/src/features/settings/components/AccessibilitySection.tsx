// Settings section for accessibility: UI font scale, reduced motion, underlined links.
import { useNamespace } from "../../../i18n/useNamespace";
import { Eye } from "@tapizlabs/ui";
import { AccessibilityControls } from "../../../shared/components/shared/AccessibilityControls";
import { SettingsCard } from "./shared/SettingsCard";

export function AccessibilitySection() {
  const { t } = useNamespace("settings");

  return (
    <SettingsCard>
      <div className="mb-3 flex items-center gap-2">
        <Eye size={15} className="text-primary-300" />
        <p className="font-display text-sm font-bold text-txt-1">{t("accessibility.readingTitle")}</p>
      </div>
      <p className="mb-3 text-xs-plus text-txt-3">{t("accessibility.fontDesc")}</p>
      <AccessibilityControls />
    </SettingsCard>
  );
}

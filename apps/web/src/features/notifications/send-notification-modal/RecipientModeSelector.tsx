import { SegmentedTabs, User, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { RecipientMode } from "./types";

interface RecipientModeSelectorProps {
  mode: RecipientMode;
  onChange: (mode: RecipientMode) => void;
}

export function RecipientModeSelector({ mode, onChange }: RecipientModeSelectorProps) {
  const { t } = useNamespace("notifications");

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-txt-2">{t("modal.recipientLabel")}</p>
      <SegmentedTabs
        activeId={mode}
        onChange={(id) => onChange(id as RecipientMode)}
        items={[
          { id: "all", label: t("modal.allStudents"), icon: <Users size={14} /> },
          { id: "single", label: t("modal.individual"), icon: <User size={14} /> },
        ]}
      />
    </div>
  );
}

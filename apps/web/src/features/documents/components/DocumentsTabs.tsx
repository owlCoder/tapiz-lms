import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

export type DocumentsTab = "mine" | "shared";

interface Props {
  active: DocumentsTab;
  sharedBadge: number;
  onChange: (tab: DocumentsTab) => void;
}

/** Google-Drive-style tab switch: "My documents" / "Shared with me" (with unseen badge). */
export function DocumentsTabs({ active, sharedBadge, onChange }: Props) {
  const { t } = useTranslation("documents");

  return (
    <SegmentedTabs
      activeId={active}
      onChange={onChange}
      items={[
        { id: "mine", label: t("tabs.mine"), icon: <Icon.FileText size={14} /> },
        {
          id: "shared",
          label: t("tabs.shared"),
          icon: <Icon.Users size={14} />,
          badge: sharedBadge > 0 ? (sharedBadge > 99 ? "99+" : sharedBadge) : undefined,
        },
      ]}
    />
  );
}



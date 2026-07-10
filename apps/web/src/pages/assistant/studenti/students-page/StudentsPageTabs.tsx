import { useTranslation } from "react-i18next";
import { Clock, UserCheck } from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../../shared/components/ui/segmentedTabs";

interface Props {
  tab: "active" | "pending";
  activeCount: number;
  pendingCount: number;
  onChange: (nextTab: "active" | "pending") => void;
}

export function StudentsPageTabs({ tab, activeCount, pendingCount, onChange }: Props) {
  const { t } = useTranslation("subjects");

  return (
    <SegmentedTabs
      activeId={tab}
      onChange={onChange}
      className="grid grid-cols-2"
      items={[
        {
          id: "active",
          label: t("studentsPage.activeTab"),
          icon: <UserCheck size={14} />,
          badge: activeCount > 0 ? activeCount : undefined,
        },
        {
          id: "pending",
          label: t("studentsPage.pendingTab"),
          icon: <Clock size={14} />,
          badge: pendingCount > 0 ? pendingCount : undefined,
        },
      ]}
    />
  );
}



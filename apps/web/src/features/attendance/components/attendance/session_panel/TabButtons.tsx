// Toggle between Present and Absent tabs in the session attendance panel.
import { useTranslation } from "react-i18next";
import { Tab } from "../../../../../types/SessionAttendanceTabs";
import { CheckCircle, X } from "@tapizlabs/ui";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../../shared/components/ui/segmentedTabStyles";

interface TabButtonsProps {
  activeTab: Tab;
  presentCount: number;
  absentCount: number;
  onTabChange: (tab: Tab) => void;
}

export function TabButtons({ activeTab, presentCount, absentCount, onTabChange }: TabButtonsProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className={segmentedTabContainerClass}>
      <button
        onClick={() => onTabChange("prisutni")}
        className={segmentedTabButtonClass({ active: activeTab === "prisutni" })}
      >
        <span className={segmentedTabIconClass(activeTab === "prisutni", "text-good transition-colors duration-200 group-hover:text-good")}>
          <CheckCircle size={14} />
        </span>
        <span>{t("panel.tabPresent", { count: presentCount })}</span>
      </button>
      <button
        onClick={() => onTabChange("odsutni")}
        className={segmentedTabButtonClass({ active: activeTab === "odsutni" })}
      >
        <span className={segmentedTabIconClass(activeTab === "odsutni", "text-warn transition-colors duration-200 group-hover:text-warn")}>
          <X size={14} />
        </span>
        <span>{t("panel.tabAbsent", { count: absentCount })}</span>
      </button>
    </div>
  );
}



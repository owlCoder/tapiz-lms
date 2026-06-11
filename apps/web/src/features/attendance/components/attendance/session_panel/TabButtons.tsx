// Toggle between Present and Absent tabs in the session attendance panel.
import { useTranslation } from "react-i18next";
import { Tab } from "../../../../../types/SessionAttendanceTabs";
import { CheckCircle, X } from "@tapizlabs/ui";

interface TabButtonsProps {
  activeTab: Tab;
  presentCount: number;
  absentCount: number;
  onTabChange: (tab: Tab) => void;
}

export function TabButtons({ activeTab, presentCount, absentCount, onTabChange }: TabButtonsProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className="flex gap-1 bg-ink-100 p-1 rounded-xl w-fit">
      <button
        onClick={() => onTabChange("prisutni")}
        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
          activeTab === "prisutni"
            ? "bg-ink-200 text-txt-1 shadow-sm"
            : "text-txt-2 hover:text-txt-1"
        }`}
      >
        <CheckCircle size={14} className={activeTab === "prisutni" ? "text-green-600" : "text-txt-3"} />
        <span>{t("panel.tabPresent", { count: presentCount })}</span>
      </button>
      <button
        onClick={() => onTabChange("odsutni")}
        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
          activeTab === "odsutni"
            ? "bg-ink-200 text-txt-1 shadow-sm"
            : "text-txt-2 hover:text-txt-1"
        }`}
      >
        <X size={14} className={activeTab === "odsutni" ? "text-red-500" : "text-txt-3"} />
        <span>{t("panel.tabAbsent", { count: absentCount })}</span>
      </button>
    </div>
  );
}


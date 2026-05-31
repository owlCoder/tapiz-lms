import { useTranslation } from "react-i18next";
import { Clock, UserCheck } from "../../../../shared/components/icons";

interface Props {
  tab: "active" | "pending";
  pendingCount: number;
  onChange: (nextTab: "active" | "pending") => void;
}

export function StudentsPageTabs({ tab, pendingCount, onChange }: Props) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex w-fit gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
      {(["active", "pending"] as const).map((key) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
            tab === key
              ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          {key === "active" ? <UserCheck size={14} /> : <Clock size={14} />}
          {key === "active" ? t("studentsPage.activeTab") : t("studentsPage.pendingTab")}
          {key === "pending" && pendingCount > 0 && (
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-300/20 text-[9px] text-primary-300">
              {pendingCount}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

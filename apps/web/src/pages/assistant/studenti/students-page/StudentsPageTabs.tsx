import { useTranslation } from "react-i18next";
import { Clock, UserCheck } from "@tapizlabs/ui";

interface Props {
  tab: "active" | "pending";
  pendingCount: number;
  onChange: (nextTab: "active" | "pending") => void;
}

export function StudentsPageTabs({ tab, pendingCount, onChange }: Props) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex w-fit gap-1 rounded-xl bg-ink-100 p-1">
      {(["active", "pending"] as const).map((key) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
            tab === key
              ? "bg-ink-100 text-txt-1 shadow-sm"
              : "text-txt-2 hover:text-txt-1"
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


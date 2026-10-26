import { useNamespace } from "../../../i18n/useNamespace";
import { Info, Check } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { TypeBadge } from "../../../features/attendance";
import type { SessionType } from "../../../constants/SessionTypes";
import { SessionTypePanel } from "./SessionTypePanel";
import type { PerTypeData } from "./types";

interface AttendanceByTypePanelProps {
  perTypeDataList: PerTypeData[];
  resolvedTab: SessionType | null;
  activeData: PerTypeData | null;
  onTabChange: (type: SessionType) => void;
}

/**
 * Attendance-by-session-type viewer: a sub-tab bar (one per session type) plus the detail
 * panel for the active type. Presentational - owns no section chrome so it can be embedded
 * inside the dashboard's content tabs.
 */
export function AttendanceByTypePanel({
  perTypeDataList,
  resolvedTab,
  activeData,
  onTabChange,
}: AttendanceByTypePanelProps) {
  const { t } = useNamespace("dashboard");

  if (perTypeDataList.length === 0) {
    return <EmptyState glyph="attendance" icon={<Check size={22} />} message={t("student.attendance.noSessions")} />;
  }

  return (
    <div className="space-y-3 p-3 sm:p-4.5">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border/60 bg-ink-300/45 p-1.5 sm:flex sm:flex-wrap">
        {perTypeDataList.map((d, i) => {
          const isActive = d.type === resolvedTab;
          const hasWarning = !d.meetsRequirement || d.examEligibility?.isEligible === false;
          const isOddLast = perTypeDataList.length % 2 !== 0 && i === perTypeDataList.length - 1;

          return (
            <button
              key={d.type}
              onClick={() => onTabChange(d.type)}
              className={`
                flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors sm:shrink-0 sm:whitespace-nowrap
                ${isOddLast ? "col-span-2 sm:col-span-1" : ""}
                ${isActive
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1 shadow-sm"
                  : "border-transparent text-txt-3 hover:bg-ink-200 hover:text-txt-1"}
              `}
            >
              <TypeBadge type={d.type} />
              <span className="ml-auto shrink-0 text-xs text-txt-4">{d.attended}/{d.totalSessions}</span>
              {hasWarning
                ? <Info size={11} className="shrink-0 text-warn" />
                : <Check size={11} className="shrink-0 text-good" />
              }
            </button>
          );
        })}
      </div>
      <div>
        {activeData && <SessionTypePanel key={activeData.type} data={activeData} />}
      </div>
    </div>
  );
}

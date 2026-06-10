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
 * panel for the active type. Presentational — owns no section chrome so it can be embedded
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
    return <EmptyState message={t("student.attendance.noSessions")} />;
  }

  return (
    <div>
      <div className="grid grid-cols-2 border-b border-border sm:flex">
        {perTypeDataList.map((d, i) => {
          const isActive = d.type === resolvedTab;
          const hasWarning = !d.meetsRequirement;
          const isOddLast = perTypeDataList.length % 2 !== 0 && i === perTypeDataList.length - 1;

          return (
            <button
              key={d.type}
              onClick={() => onTabChange(d.type)}
              className={`
                flex items-center gap-2 border-b-2 px-3 py-3 font-mono text-[11px] tracking-wide transition-colors sm:shrink-0 sm:whitespace-nowrap
                ${isOddLast ? "col-span-2 sm:col-span-1" : ""}
                ${isActive
                  ? "border-primary-400 bg-ink-300 text-txt-1"
                  : "border-transparent text-txt-3 hover:bg-ink-300 hover:text-txt-2"}
              `}
            >
              <TypeBadge type={d.type} />
              <span className="ml-auto shrink-0 font-mono text-[10px] text-txt-4">{d.attended}/{d.totalSessions}</span>
              {hasWarning
                ? <Info size={11} className="shrink-0 text-warn" />
                : <Check size={11} className="shrink-0 text-good" />
              }
            </button>
          );
        })}
      </div>
      <div className="px-4.5 pb-4.5 pt-4.5">
        {activeData && <SessionTypePanel key={activeData.type} data={activeData} />}
      </div>
    </div>
  );
}

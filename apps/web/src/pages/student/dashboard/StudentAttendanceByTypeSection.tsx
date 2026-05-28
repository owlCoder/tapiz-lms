import { useNamespace } from "../../../i18n/useNamespace";
import { Alert, Check } from "../../../shared/components/icons";
import { TypeBadge } from "../../../features/attendance/components/sessions/TypeBadge";
import type { SessionType } from "../../../constants/SessionTypes";
import { SectionHeader } from "./SectionHeader";
import { SessionTypePanel } from "./SessionTypePanel";
import type { PerTypeData } from "./types";

interface StudentAttendanceByTypeSectionProps {
  loading: boolean;
  subjectId: number | null;
  perTypeDataList: PerTypeData[];
  resolvedTab: SessionType | null;
  activeData: PerTypeData | null;
  absenceThreshold: number;
  onTabChange: (type: SessionType) => void;
  sectionNumber: () => string;
}

export function StudentAttendanceByTypeSection({
  loading,
  subjectId,
  perTypeDataList,
  resolvedTab,
  activeData,
  absenceThreshold,
  onTabChange,
  sectionNumber,
}: StudentAttendanceByTypeSectionProps) {
  const { t } = useNamespace("dashboard");

  if (loading || !subjectId) {
    return null;
  }

  return (
    <section>
      <SectionHeader number={sectionNumber()} title={t("student.sections.attendanceByType")} />
      {perTypeDataList.length === 0 ? (
        <div className="border border-border bg-ink-200 px-4 py-8 text-center">
          <p className="font-mono text-[11px] tracking-widest text-txt-4">
            {t("student.attendance.noSessions")}
          </p>
        </div>
      ) : (
        <div className="border border-border bg-ink-200 animate-fade-in-up [animation-delay:130ms]">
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
                    ? <Alert size={11} className="shrink-0 text-warn" />
                    : <Check size={11} className="shrink-0 text-good" />
                  }
                </button>
              );
            })}
          </div>
          <div className="px-4.5 pb-4.5">
            {activeData && (
              <SessionTypePanel
                key={activeData.type}
                data={activeData}
                absenceThreshold={absenceThreshold}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

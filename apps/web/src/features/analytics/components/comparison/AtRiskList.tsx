import { useState } from "react";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { useNamespace } from "../../../../i18n/useNamespace";
import { CheckCircle, EmptyState } from "@tapizlabs/ui";

const ITEMS_PER_PAGE = 6;

export interface AtRiskListProps {
  stats: AttendanceStats;
  threshold: number;
  colorTheme: "primary" | "amber";
}

export function AtRiskList({ stats, threshold, colorTheme }: AtRiskListProps) {
  const { t } = useNamespace('analytics');
  const [page, setPage] = useState(1);

  const allAtRisk = stats.perStudent
    .filter((s) => stats.totalSessions - parseInt(s.count) > threshold)
    .sort((a, b) => parseInt(a.count) - parseInt(b.count));

  const totalItems = allAtRisk.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const paginatedStudents = allAtRisk.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const borderColorClass = colorTheme === "primary" ? "border-primary-300/40" : "border-signal-400/30";
  const bgColorClass = colorTheme === "primary" ? "bg-primary-300/4" : "bg-signal-400/5";
  const textColorClass = colorTheme === "primary" ? "text-primary-300" : "text-signal-400";

  if (totalItems === 0) {
    return (
      <EmptyState
        glyph="attendance"
        icon={<CheckCircle size={24} />}
        size="compact"
        surface={false}
        className="min-h-40"
        message={t("atRisk.allOk")}
        description={t("atRisk.allOkSub")}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {paginatedStudents.map((student, idx) => {
          const absences = stats.totalSessions - parseInt(student.count);
          const attendancePct = stats.totalSessions > 0
            ? Math.round((parseInt(student.count) / stats.totalSessions) * 100)
            : 0;
          const remainingAllowed = threshold - absences;

          return (
            <div
              key={student.indexNumber}
              className={`space-y-1.5 rounded-xl border p-3.5 [animation:var(--animate-fade-in-up)] ${borderColorClass} ${bgColorClass}`}
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <p className="truncate text-xs font-semibold text-txt-1">
                {student.firstName} {student.lastName}
              </p>
              <p className="truncate text-2xs text-txt-4">
                {student.smer} / {student.indexNumber}
              </p>
              <div className="flex justify-between items-baseline">
                <span className="text-2xs text-txt-3">
                  {student.count}/{stats.totalSessions} {t("atRisk.absShort")}
                </span>
                <span className="text-sm font-bold text-warn">{attendancePct}%</span>
              </div>
              <p className={`text-[0.5625rem] ${textColorClass}`}>
                {t("atRisk.remaining", { count: remainingAllowed < 0 ? 0 : remainingAllowed })}
              </p>
            </div>
          );
        })}
      </div>
      {totalPages > 1 && (
        <div className="mt-4 pt-2">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            totalItems={totalItems}
            pageSize={ITEMS_PER_PAGE}
          />
        </div>
      )}
    </div>
  );
}

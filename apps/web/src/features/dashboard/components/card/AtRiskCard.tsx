import { useState, useEffect, useMemo } from "react";
import type { AtRiskStudent } from "../../../../shared/types/StatsRow";
import { Info, Select } from "@tapizlabs/ui";
import { AllPresentState } from "../../../../shared/components/shared/AllPresentState";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { useNamespace } from "../../../../i18n/useNamespace";

const AT_RISK_PAGE_SIZE = 6;

export function AtRiskCard({
  students,
  monthlyAvg,
  subjectOptions,
}: {
  students: AtRiskStudent[];
  monthlyAvg: number | null;
  subjectOptions: { id: number; name: string; academicYear?: string }[];
}) {
  const { t } = useNamespace('dashboard');
  const [filterSubject, setFilterSubject] = useState<number | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (filterSubject === "all") return students;
    const selectedName = subjectOptions.find((x) => x.id === filterSubject)?.name;
    if (!selectedName) return [];
    return students.filter((s) => s.subjectName === selectedName);
  }, [students, filterSubject, subjectOptions]);

  const totalPages = Math.ceil(filtered.length / AT_RISK_PAGE_SIZE);
  const paginatedStudents = filtered.slice(page * AT_RISK_PAGE_SIZE, (page + 1) * AT_RISK_PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => setPage(0), 0);
    return () => clearTimeout(timer);
  }, [filterSubject]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm animate-fade-in-up" style={{ animationDelay: "160ms" }}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4.5 py-3.5">
        <div className="flex items-center gap-[10px]">
          <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
            <Info size={16} />
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-txt-1">
              {t("atRiskCard.title")}
            </div>
            <div className="kicker mt-0.5 text-txt-3">
              {monthlyAvg !== null
                ? t("atRiskCard.avgAttendance", { pct: monthlyAvg })
                : t("atRiskCard.monthlyData")}
            </div>
          </div>
        </div>
        {students.length > 0 && (
          <span className="whitespace-nowrap rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 py-1 text-2xs font-semibold text-txt-1">
            {students.length} {t("atRiskCard.students")}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 px-4.5 py-3.5">
        {subjectOptions.length > 1 && (
          <div className="flex flex-col gap-1.5 sm:max-w-64">
            <span className="kicker text-txt-4">{t("atRiskCard.filterLabel")}</span>
            <Select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="rounded-sm h-10 w-full border border-border-hi bg-ink-300 px-3 text-sm text-txt-2 outline-none transition-colors focus:border-txt-1"
            >
              <option value="all">{t("atRiskCard.allSubjects")}</option>
              {subjectOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}{s.academicYear ? ` ${s.academicYear}` : ""}
                </option>
              ))}
            </Select>
          </div>
        )}

        {filtered.length === 0 ? (
          <AllPresentState
            message={filterSubject !== "all" ? t("atRiskCard.emptyForSubject") : t("atRiskCard.empty")}
            sub={t("atRiskCard.allInNorm")}
          />
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11.5rem),1fr))] gap-2">
              {paginatedStudents.map((s, i) => (
                <div
                  key={`${s.studentId}-${s.subjectName}`}
                  className="flex flex-col gap-2 rounded-lg border border-border/60 bg-ink-100 px-3.5 py-3 animate-fade-in-up"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold leading-snug text-txt-1">
                        {s.firstName} {s.lastName}
                      </div>
                      <div className="line-clamp-2 text-2xs font-semibold text-txt-4">
                        {s.subjectName}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs-plus font-bold text-warn">
                      {Math.round(s.attendancePct)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                    <span className="text-2xs text-txt-3">
                      {s.attended}/{s.totalSessions} term.
                    </span>
                    <span className="text-2xs font-semibold text-primary-300">
                      {t("atRiskCard.remaining", { count: s.remainingAllowed < 0 ? 0 : s.remainingAllowed })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-auto border-t border-border pt-3">
                <Pagination
                  page={page + 1}
                  totalPages={totalPages}
                  onChange={(p) => setPage(p - 1)}
                  totalItems={filtered.length}
                  pageSize={AT_RISK_PAGE_SIZE}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
